// UI 预览与项目评论文件服务。--lan 可供同一 Wi-Fi 的手机访问。
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const os = require('node:os');
const { URL } = require('node:url');
const ROOT = path.resolve(__dirname, '..');
const DATA = path.join(ROOT, 'src/preview/preview-comments.json');
const PROJECT = 'xiaotu-visual-redesign';
const PORT = Number(process.env.PREVIEW_PORT || 4173);
const LAN = process.argv.includes('--lan');
const lanAddresses = () => Object.values(os.networkInterfaces()).flat().filter(item => item && !item.internal && item.family === 'IPv4').map(item => item.address);
const allowedHosts = () => new Set(['127.0.0.1', 'localhost', ...(LAN ? lanAddresses() : [])].map(host => `${host}:${PORT}`));
const API = '/__preview/comments';
const hash = data => crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
const str = (x, max) => typeof x === 'string' && x.length > 0 && x.length <= max;
const fraction = x => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1;
function validate(data) {
  if (!data || data.schemaVersion !== 1 || data.projectId !== PROJECT || !Array.isArray(data.comments) || data.comments.length > 10000) throw Error('评论文件版本或项目不正确。');
  const ids = new Set();
  for (const c of data.comments) {
    const a = c?.anchor;
    if (!c || !str(c.id,160) || ids.has(c.id) || !str(c.pageId,160) || !str(c.pageLabel,240) || !str(c.body,5000) || !c.body.trim() || !str(c.createdAt,40) || !Number.isFinite(Date.parse(c.createdAt)) || !str(c.updatedAt,40) || !Number.isFinite(Date.parse(c.updatedAt)) || !a || !fraction(a.rx) || !fraction(a.ry) || !fraction(a.x) || typeof a.y !== 'number' || !Number.isFinite(a.y) || a.y < 0 || !['content','viewport'].includes(a.area) || (a.elementId !== undefined && !str(a.elementId,240))) throw Error('评论内容或位置格式不正确。');
    ids.add(c.id);
  }
  return {schemaVersion:1, projectId:PROJECT, comments:data.comments};
}
function read() { return validate(JSON.parse(fs.readFileSync(DATA, 'utf8'))); }
function persist(snapshot) {
  const temp = DATA + '.' + crypto.randomUUID() + '.tmp';
  try {
    const fd = fs.openSync(temp, 'wx', 0o600);
    try { fs.writeFileSync(fd, JSON.stringify(snapshot,null,2)+'\n'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    fs.renameSync(temp, DATA);
  } finally { if (fs.existsSync(temp)) fs.unlinkSync(temp); }
}
const mime = {'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.ico':'image/x-icon'};
function json(res,status,data) { res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}); res.end(JSON.stringify(data)); }
const server = http.createServer(async (req,res) => {
  const expectedHost = `127.0.0.1:${PORT}`;
  if (!allowedHosts().has(req.headers.host)) return json(res,403,{error:'请使用预览服务显示的地址访问。'});
  const url = new URL(req.url, `http://${expectedHost}`);
  if (url.pathname === API) {
    try {
      if (req.method === 'GET') { const snapshot = read(); return json(res,200,{snapshot,revision:hash(snapshot)}); }
      if (req.method !== 'POST') return json(res,405,{error:'不支持此操作。'});
      if (req.headers.origin !== `http://${req.headers.host}` || !req.headers['content-type']?.startsWith('application/json')) return json(res,403,{error:'请从本地预览页面保存评论。'});
      const chunks = []; let size = 0;
      for await (const chunk of req) { size += chunk.length; if (size > 10*1024*1024) return json(res,413,{error:'评论文件超过 10MB。'}); chunks.push(chunk); }
      const operation = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      // Reading, merging and atomic rename run synchronously: concurrent browsers cannot lose updates.
      const snapshot = read();
      if (operation.revision !== hash(snapshot)) return json(res,409,{error:'另一窗口已更新评论，已重新读取。请检查后再次保存。'});
      const comments = new Map(snapshot.comments.map(c=>[c.id,c]));
      if (operation.action === 'upsert') {
        const c = validate({schemaVersion:1,projectId:PROJECT,comments:[operation.comment]}).comments[0];
        comments.set(c.id,c);
      } else if (operation.action === 'delete' && str(operation.id,160)) comments.delete(operation.id);
      else if (operation.action === 'import' || operation.action === 'migrate') {
        const incoming = validate(operation.snapshot);
        for (const c of incoming.comments) {
          const old = comments.get(c.id);
          if (!old || Date.parse(c.updatedAt) >= Date.parse(old.updatedAt)) comments.set(c.id,c);
        }
        if (operation.action === 'migrate') {
          if (!Array.isArray(operation.deletedIds) || !operation.deletedIds.every(id=>str(id,160))) throw Error('旧评论删除记录格式不正确。');
          operation.deletedIds.forEach(id=>comments.delete(id));
        }
      } else return json(res,400,{error:'评论操作不正确。'});
      const next = validate({...snapshot,comments:[...comments.values()].sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id))});
      persist(next);
      return json(res,200,{snapshot:next,revision:hash(next)});
    } catch (error) { return json(res,400,{error:'无法读取或保存评论：'+error.message}); }
  }
  if (!['GET','HEAD'].includes(req.method)) return json(res,405,{error:'不支持此操作。'});
  try {
    const requested = decodeURIComponent(url.pathname === '/' ? '/UI统一预览.html' : url.pathname);
    const file = path.resolve(ROOT, '.' + requested);
    const relative = path.relative(ROOT,file);
    if (relative.startsWith('..') || relative.split(path.sep).some(p=>p.startsWith('.')) || relative.startsWith('node_modules') || !fs.realpathSync(file).startsWith(ROOT+path.sep)) return json(res,403,{error:'无法访问此文件。'});
    const stat = fs.statSync(file);
    if (!stat.isFile()) return json(res,404,{error:'文件不存在。'});
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':'no-store'});
    if (req.method === 'HEAD') res.end(); else fs.createReadStream(file).pipe(res);
  } catch { json(res,404,{error:'文件不存在。'}); }
});
server.on('error', async error=>{
  if (error.code === 'EADDRINUSE' && process.argv.includes('--open')) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}${API}`);
      const data = await response.json();
      if (response.ok && data.snapshot?.projectId === PROJECT) {
        console.log('预览服务已在运行，正在打开。');
        if (process.platform === 'darwin') require('node:child_process').execFile('open', [`http://127.0.0.1:${PORT}/`]);
        return;
      }
    } catch {}
  }
  console.error(error.code === 'EADDRINUSE' ? `端口 ${PORT} 已被使用。若已启动预览，请打开 http://127.0.0.1:${PORT}/；否则设置 PREVIEW_PORT 后重试。` : error.message);
  process.exitCode=1;
});
read();
server.listen(PORT,LAN ? '0.0.0.0' : '127.0.0.1',()=>{
  console.log(`UI 预览：http://127.0.0.1:${PORT}/\n评论保存到：${DATA}\n关闭此窗口将停止预览服务。`);
  if (LAN) for (const address of lanAddresses()) console.log(`手机全部页面预览：http://${address}:${PORT}/`);
  if (process.argv.includes('--open') && process.platform === 'darwin') require('node:child_process').execFile('open', [`http://127.0.0.1:${PORT}/`]);
});
