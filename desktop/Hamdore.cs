using System;
using System.IO;
using System.Text;
using System.Drawing;
using System.Reflection;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Obj=System.Collections.Generic.Dictionary<string,object>;

[assembly: AssemblyTitle("هم‌دوره")]
[assembly: AssemblyProduct("Hamdore")]
[assembly: AssemblyVersion("1.0.0.0")]
static class Boot {
 public static string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Hamdore");
 public static bool test;
 public static byte[] Read(string name){
  using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream(name)){
   if(s==null)return null;
   using(var m=new MemoryStream()){s.CopyTo(m);return m.ToArray();}
  }
 }
 [DllImport("user32.dll")]static extern bool SetProcessDPIAware();
 [STAThread] static void Main(string[] args){
  test=Array.IndexOf(args,"--self-test")>=0;
  if(test)root=Path.Combine(Path.GetTempPath(),"Hamdore-"+Guid.NewGuid().ToString("N"));
  try{
   Directory.CreateDirectory(root);
   AppDomain.CurrentDomain.AssemblyResolve+=(o,e)=>{
    var name=new AssemblyName(e.Name).Name;
    if(name!="Microsoft.Web.WebView2.Core"&&name!="Microsoft.Web.WebView2.WinForms")return null;
    return Assembly.Load(Read(name+".dll"));
   };
   SetProcessDPIAware();Application.EnableVisualStyles();
   Application.SetCompatibleTextRenderingDefault(false);
   Run();
  }catch(Exception e){Error(e);}
 }
 public static void Error(Exception e){
  Environment.ExitCode=1;
  if(test)Console.Error.WriteLine(e);
  else MessageBox.Show("اجرای هم‌دوره با خطا روبه‌رو شد. نصب Microsoft Edge WebView2 را بررسی کنید.\n"+e.Message,"هم‌دوره");
 }
 [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
 static void Run(){Application.Run(new MainWindow());}
}

class MainWindow:Form {
 const string origin="https://hamdore.invalid";
 readonly WebView2 view=new WebView2();
 readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=100000000};
 string catalog=Path.Combine(Boot.root,"research.json");
 public MainWindow(){
  Text="هم‌دوره | پژوهش تاریخی";
  Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
  StartPosition=FormStartPosition.CenterScreen;Size=new Size(1300,850);MinimumSize=new Size(860,580);
  if(Boot.test){Opacity=0;ShowInTaskbar=false;}else WindowState=FormWindowState.Maximized;
  Controls.Add(view);view.Dock=DockStyle.Fill;
  Shown+=Init;
 }
 async void Init(object sender,EventArgs args){
  try{
   string dir=Path.Combine(Boot.root,"webview-2903");
   Directory.CreateDirectory(dir);
   string loader=Path.Combine(dir,"WebView2Loader.dll");
   if(!File.Exists(loader))File.WriteAllBytes(loader,Boot.Read("WebView2Loader.dll"));
   CoreWebView2Environment.SetLoaderDllFolderPath(dir);
   var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Boot.root,"Browser"));
   await view.EnsureCoreWebView2Async(env);
   var core=view.CoreWebView2;
   core.Settings.AreDevToolsEnabled=false;
   core.Settings.IsStatusBarEnabled=false;
   core.Settings.AreDefaultContextMenusEnabled=false;
   core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
   core.WebResourceRequested+=Serve;
   core.NavigationStarting+=(o,e)=>{if(!e.Uri.StartsWith(origin+"/"))e.Cancel=true;};
   core.NewWindowRequested+=(o,e)=>e.Handled=true;
   core.DownloadStarting+=(o,e)=>{e.Handled=true;using(var d=new SaveFileDialog()){
    d.FileName=Path.GetFileName(e.ResultFilePath);
    if(d.ShowDialog(this)==DialogResult.OK)e.ResultFilePath=d.FileName;else e.Cancel=true;
   }};
   core.Navigate(origin+"/");
   if(Boot.test)await Test();
  }catch(Exception ex){Boot.Error(ex);Close();}
 }
 Obj LoadData(string file){return (Obj)json.DeserializeObject(File.ReadAllText(file));}
 object[] Projects(Obj db){return (object[])db["projects"];}
 string GetProjects(){
  if(!File.Exists(catalog))return "null";
  Obj db=LoadData(catalog);object[] items=Projects(db);
  for(int i=0;i<items.Length;i++){
   Obj item=(Obj)items[i];
   if(!item.ContainsKey("external"))continue;
   try{
    Obj full=LoadData((string)item["external"]);
    if(!Equals(full["projectId"],item["projectId"])||!(full["people"] is object[])||!(full["records"] is object[]))throw new IOException();
    full["external"]=item["external"];items[i]=full;
   }catch{item["offline"]=true;item["people"]=new object[0];item["records"]=new object[0];}
  }
  return json.Serialize(db);
 }
 int Revision(Obj db){return db!=null&&db.ContainsKey("revision")?Convert.ToInt32(db["revision"]):0;}
 void Write(string file,object data,bool create){
  var tmp=file+"."+Guid.NewGuid().ToString("N")+".tmp";
  try{
   File.WriteAllText(tmp,json.Serialize(data),new UTF8Encoding(false));
   if(create)File.Move(tmp,file);
   else File.Replace(tmp,file,file==catalog?Path.Combine(Boot.root,"research.previous.json"):null);
  }finally{if(File.Exists(tmp))File.Delete(tmp);}
 }
 string Save(Obj db){
  using(var mutex=new System.Threading.Mutex(false,"Local\\HamdoreSaveV1")){
   if(!mutex.WaitOne(3000))throw new IOException();
   try{
    Obj old=File.Exists(catalog)?LoadData(catalog):null;
    if(Revision(old)!=Revision(db))return null;
    object[] items=Projects(db),previous=old==null?new object[0]:Projects(old);
    if(items.Length<previous.Length)return null;
    int edited=Convert.ToInt32(db["edited"]);
    Obj created=null;
    for(int i=0;i<items.Length;i++){
     Obj q=(Obj)items[i],prior=i<previous.Length?(Obj)previous[i]:null;
     if(prior!=null&&prior.ContainsKey("external")){
      items[i]=prior;
      if(i!=edited||q.ContainsKey("offline"))continue;
      string file=(string)prior["external"];
      if(!Equals(prior["projectId"],q["projectId"])||!Equals(LoadData(file)["projectId"],q["projectId"]))throw new IOException();
      q.Remove("external");Write(file,q,false);prior["name"]=q["name"];
     }else if(q.ContainsKey("external"))throw new IOException();
     else if(q.ContainsKey("newFolder")&&prior==null&&i==edited){
      string folder=(string)q["newFolder"];
      if(!Path.IsPathRooted(folder)||!Directory.Exists(folder))throw new IOException();
      string id=Guid.NewGuid().ToString(),stem=(string)q["name"];
      foreach(char c in Path.GetInvalidFileNameChars())stem=stem.Replace(c,'_');
      string file=Path.Combine(Path.GetFullPath(folder),stem.Substring(0,Math.Min(100,stem.Length))+"-"+id.Substring(0,8)+".hamdore.json");
      q.Remove("newFolder");q["projectId"]=id;Write(file,q,true);
      created=new Obj{{"external",file},{"projectId",id},{"name",q["name"]}};items[i]=created;
     }
    }
    db.Remove("edited");db["revision"]=Revision(old)+1;Write(catalog,db,old==null);
    return json.Serialize(new {created=created,revision=db["revision"]});
   }finally{mutex.ReleaseMutex();}
  }
 }
 void Reply(CoreWebView2WebResourceRequestedEventArgs e,string text,int code){
  e.Response=view.CoreWebView2.Environment.CreateWebResourceResponse(new MemoryStream(Encoding.UTF8.GetBytes(text)),code,code==200?"OK":"Error","Content-Type: application/json; charset=utf-8\r\nCache-Control: no-store");
 }
 async void Serve(object sender,CoreWebView2WebResourceRequestedEventArgs e){
  try{
   var r=e.Request;
   if(!r.Uri.StartsWith(origin+"/")){if(r.Uri.StartsWith("https:")||r.Uri.StartsWith("http:"))Reply(e,"null",403);return;}
   string name=new Uri(r.Uri).AbsolutePath.Substring(1);
   if(name=="folder"&&r.Method=="POST"){
    var def=e.GetDeferral();
    try{
     await Task.Yield();
     using(var d=new FolderBrowserDialog()){
      d.Description="پوشهٔ ذخیره پروژه را انتخاب کنید";
      Reply(e,json.Serialize(d.ShowDialog(this)==DialogResult.OK?d.SelectedPath:""),200);
     }
    }finally{def.Complete();}
    return;
   }
   if(name=="data"){
    if(r.Method=="GET"){Reply(e,GetProjects(),200);return;}
    using(var reader=new StreamReader(r.Content,Encoding.UTF8)){
     string result=Save((Obj)json.DeserializeObject(reader.ReadToEnd()));
     Reply(e,result??"null",result==null?409:200);
    }
    return;
   }
   if(name=="")name="index.html";
   byte[] content=Boot.Read("web."+name);
   if(content==null){Reply(e,"null",404);return;}
   string type="text/html; charset=utf-8";
   switch(Path.GetExtension(name)){
    case ".css":type="text/css";break;
    case ".js":type="text/javascript; charset=utf-8";break;
    case ".svg":type="image/svg+xml";break;
    case ".woff2":type="font/woff2";break;
   }
   e.Response=view.CoreWebView2.Environment.CreateWebResourceResponse(new MemoryStream(content),200,"OK","Content-Type: "+type+"\r\nCache-Control: no-store");
  }catch(Exception ex){if(Boot.test)Console.Error.WriteLine(ex);Reply(e,"null",500);}
 }
 async Task WaitFor(string expr){
  for(int i=0;i<90;i++){if(await view.ExecuteScriptAsync("Boolean("+expr+")")=="true")return;await Task.Delay(100);}
  throw new Exception("Test failed: "+expr+" "+await view.ExecuteScriptAsync("document.body.innerText.slice(-250)"));
 }
 async Task Test(){
  await WaitFor("document.querySelector('.openProject')");
  await view.ExecuteScriptAsync("project();document.querySelector('[name=name]').value='آزمایش';document.querySelector('#location').value="+json.Serialize(Boot.root)+";document.querySelector('form').requestSubmit()");
  await WaitFor("document.querySelector('.addPerson')");
  await view.ExecuteScriptAsync("editPerson();document.querySelector('[name=name]').value='نمونه';document.querySelector('[name=birth]').value='۱۳۰۲';document.querySelector('form').requestSubmit()");
  await WaitFor("document.querySelector('.lifeRow') && db.revision===2");
  view.Reload();await Task.Delay(450);
  await WaitFor("document.querySelector('.openProject') && db.projects[1].people.length===1");
    Console.WriteLine("PASS: desktop create, save and reopen");
  var existing=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Hamdore","research.json");
  if(File.Exists(existing)){
   catalog=existing;
   int count=Projects(LoadData(existing)).Length;
   await view.ExecuteScriptAsync("document.body.innerHTML=''");
   view.Reload();
   await WaitFor("document.querySelectorAll('.openProject').length==="+count);
   Console.WriteLine("PASS: existing projects visible: "+count);
  }
  Close();
 }
}


