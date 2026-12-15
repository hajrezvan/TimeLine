const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
process.chdir(__dirname)
const host='127.0.0.1:4189'
http.createServer(async(req,res)=>{
 const fail=n=>{res.writeHead(n);res.end()}
 try{
 if(req.headers.host!==host||req.headers.origin&&req.headers.origin!=='http://'+host)return fail(403)
 res.setHeader('Cache-Control','no-store')
 if(req.url==='/folder'&&req.method==='POST'&&req.headers.origin==='http://'+host&&req.headers['content-type']==='application/json'){
 const command=`Add-Type -AssemblyName System.Windows.Forms
 [Console]::OutputEncoding=[Text.Encoding]::UTF8
 $picker=New-Object Windows.Forms.FolderBrowserDialog
 $picker.Description='محل ذخیره پروژه را انتخاب کنید'
 $owner=New-Object Windows.Forms.Form
 $owner.TopMost=$true
 if($picker.ShowDialog($owner) -eq 'OK'){[Console]::Write($picker.SelectedPath)}
 $picker.Dispose()
 $owner.Dispose()`
 require('node:child_process').execFile('powershell.exe',['-NoProfile','-STA','-EncodedCommand',Buffer.from(command,'utf16le').toString('base64')],{windowsHide:true},(err,out)=>err?fail(500):res.end(JSON.stringify(out.trim())))
 return
 }
 if(req.url==='/data'){
 res.setHeader('Content-Type','application/json')
 const catalog=()=>fs.existsSync('research.json')?JSON.parse(fs.readFileSync('research.json','utf8')):null
 if(req.method==='GET'){
 const db=catalog()
 if(db)db.projects=db.projects.map(q=>{
 if(!q.external)return q
 try{
 const project=JSON.parse(fs.readFileSync(q.external,'utf8'))
 if(project.projectId!==q.projectId||!Array.isArray(project.people)||!Array.isArray(project.records))throw Error()
 return {...project,external:q.external}
 }catch{return {...q,offline:true,people:[],records:[]}}
 })
 return res.end(JSON.stringify(db))
 }
 if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return fail(403)
 let body=''
 req.setEncoding('utf8')
 for await(const part of req){body+=part;if(body.length>80000000)return fail(413)}
 const db=JSON.parse(body),old=catalog()
 if((db.revision||0)!==(old?.revision||0))return fail(409)
 const crypto=require('node:crypto')
 const selected=db.projects[db.edited]
 let created
 db.projects=db.projects.map((q,i)=>{
 const previous=old?.projects[i]
 if(previous?.external){
 if(previous.projectId!==q.projectId)throw Error()
 if(q!==selected||q.offline)return previous
 const file=previous.external
 if(JSON.parse(fs.readFileSync(file,'utf8')).projectId!==q.projectId)throw Error()
 const {external,offline,...data}=q
 const tmp=file+'.'+crypto.randomUUID()+'.tmp'
 fs.writeFileSync(tmp,JSON.stringify(data),{flag:'wx'})
 fs.renameSync(tmp,file)
 return {...previous,name:q.name}
 }
 if(q.external)throw Error()
 if(q.newFolder&&q===selected&&!previous){
 const folder=path.resolve(q.newFolder)
 if(!path.isAbsolute(q.newFolder)||!fs.statSync(folder).isDirectory())throw Error()
 const stem=q.name.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,100)
 const projectId=crypto.randomUUID()
 const external=path.join(folder,stem+'-'+projectId.slice(0,8)+'.hamdore.json')
 const {newFolder,...data}=q
 fs.writeFileSync(external,JSON.stringify({...data,projectId}),{flag:'wx'})
 created={external,projectId,name:q.name}
 return created
 }
 return q
 })
 if(old&&old.projects.length>db.projects.length)return fail(409)
 delete db.edited
 db.revision=(db.revision||0)+1
 fs.writeFileSync('research.tmp',JSON.stringify(db))
 if(fs.existsSync('research.json'))fs.copyFileSync('research.json','research.previous.json')
 fs.renameSync('research.tmp','research.json')
 return res.end(JSON.stringify({created,revision:db.revision}))
 }
 const f=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^[\w.-]+\.(js|css|html|woff2|svg)$/.test(f)||!fs.existsSync('public/'+f))return fail(404)
 res.setHeader('Content-Type',({js:'application/javascript',css:'text/css',html:'text/html',woff2:'font/woff2',svg:'image/svg+xml'})[path.extname(f).slice(1)])
 res.end(fs.readFileSync('public/'+f))
 }catch(e){fail(500)}
}).listen(4189,'127.0.0.1')

