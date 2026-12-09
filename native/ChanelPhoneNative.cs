using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;
using System.Windows.Automation;

internal static class NativePhone {
 static readonly string[] Expected={"0BBC4704194AF6126318844115916F9236A2F22EA12E79EE2B692B7882E4C93A","397AF3BF4797716E2A74269AC846D5B1472BB42B1732398342AF8F69E41230F8"};
 static readonly int[] Ids={1055,1018,1019,1143,1144};
 delegate bool EnumProc(IntPtr hwnd,IntPtr data);
 [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc cb,IntPtr d);
 [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr h,EnumProc cb,IntPtr d);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
 [DllImport("user32.dll")] static extern int GetDlgCtrlID(IntPtr h);
 [DllImport("user32.dll")] static extern IntPtr GetParent(IntPtr h);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
 [DllImport("user32.dll",CharSet=CharSet.Unicode,EntryPoint="SendMessageTimeoutW")] static extern IntPtr SendText(IntPtr h,uint msg,IntPtr w,string l,uint flags,uint timeout,out IntPtr result);
 [DllImport("user32.dll",CharSet=CharSet.Unicode,EntryPoint="SendMessageTimeoutW")] static extern IntPtr ReadText(IntPtr h,uint msg,IntPtr w,StringBuilder l,uint flags,uint timeout,out IntPtr result);
 [DllImport("user32.dll")] static extern bool IsWindowEnabled(IntPtr h);
 [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h,uint command);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,StringBuilder s,int n);
 [DllImport("user32.dll",SetLastError=true)] static extern bool SetWindowPos(IntPtr h,IntPtr after,int x,int y,int cx,int cy,uint flags);
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll",SetLastError=true)] static extern IntPtr SendMessageTimeout(IntPtr h,uint msg,IntPtr w,IntPtr l,uint flags,uint timeout,out IntPtr result);
 [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr h,int command);
 [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h,int index);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h,StringBuilder s,int max);
 static bool MainPanel(Panel p){var title=new StringBuilder(128);GetWindowText(p.Root,title,title.Capacity);return p.Full&&(title.ToString().StartsWith("InfinitySip",StringComparison.OrdinalIgnoreCase)||title.ToString().StartsWith("Chanel SIP",StringComparison.OrdinalIgnoreCase))&&p.Children.Any(h=>ClassName(h)=="msctls_statusbar32");}
 static IntPtr Sibling(Panel p,int id,string cls){IntPtr h;if(!p.Controls.TryGetValue(1055,out h))return IntPtr.Zero;var parent=GetParent(h);var matches=p.Children.Where(x=>GetParent(x)==parent&&GetDlgCtrlID(x)==id&&ClassName(x)==cls&&VisibleWithin(x,p.Root)).ToList();return matches.Count==1?matches[0]:IntPtr.Zero;}
 static bool ValidNumber(string number){return Regex.IsMatch(number??"",@"^\+?[0-9]{6,15}$");}
 static bool CanDial(Panel p,string status){return p.Full&&!p.Active&&(status=="online"||status=="registered"||status=="ready")&&Sibling(p,1078,"ComboBox")!=IntPtr.Zero&&Sibling(p,1022,"Button")!=IntPtr.Zero;}
 static bool SameOwner(IntPtr h,int pid){uint p;GetWindowThreadProcessId(h,out p);return h!=IntPtr.Zero&&p==(uint)pid;}
 static readonly string[] HookNames={"ChanelSipEventOutgoing","ChanelSipEventIncoming","ChanelSipEventRing","ChanelSipEventStart","ChanelSipEventEnd"};
 static readonly string[] HookKinds={"outgoing","incoming","ring","start","end"};
 static string ProcessIdentity(Process p){return p.Id.ToString()+":"+p.StartTime.ToUniversalTime().Ticks.ToString();}
 static string CallerKey(string s){
  string value=(s??"").Trim();
  if(value.Length==0||value.Length>256||value.Any(Char.IsControl))return "";
  var m=Regex.Match(value,@"^(?:sips?:)?(\+?[0-9]{6,15})(?:@[^;\s]+)?$",RegexOptions.IgnoreCase);
  if(m.Success)value=m.Groups[1].Value.TrimStart('+');
  else if(!Regex.IsMatch(value,@"^(?:sips?:)?[A-Za-z0-9_.+*#%-]+(?:@[A-Za-z0-9_.:\[\]-]+)?$",RegexOptions.IgnoreCase))return "";
  using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(value))).Replace("-","").ToLowerInvariant();
 }
 static int RecordHook(string[] args,int kind){
  string dir=AppDomain.CurrentDomain.BaseDirectory,target=Path.Combine(dir,"InfinitySip.exe");
  var matches=Process.GetProcessesByName("InfinitySip").Where(q=>Exact(q,target)).ToList();
  try{
   if(matches.Count!=1||args.Length!=1)return 0;
   string key=CallerKey(args[0]);if(key.Length==0)return 0;
   string identity=ProcessIdentity(matches[0]);
   string events=Path.Combine(dir,"ChanelSip-events");Directory.CreateDirectory(events);
   if((File.GetAttributes(events)&FileAttributes.ReparsePoint)!=0)return 1;
   string file=Path.Combine(events,DateTime.UtcNow.Ticks.ToString("D19")+"-"+Guid.NewGuid().ToString("N"));
   File.WriteAllText(file+".tmp",identity+"|"+HookKinds[kind]+"|"+key,Encoding.ASCII);
   File.Move(file+".tmp",file+".evt");
   foreach(var old in Directory.GetFiles(events,"*.evt").OrderByDescending(x=>x).Skip(128))try{File.Delete(old);}catch{}
   foreach(var old in Directory.GetFiles(events,"*.repaired").OrderByDescending(x=>x).Skip(128))try{File.Delete(old);}catch{}
   return 0;
  }finally{foreach(var proc in matches)proc.Dispose();}
 }
 sealed class CallEvent {public long Time;public string Kind,Caller;}
 static List<CallEvent> ReadEvents(Panel p,string target){
  var result=new List<CallEvent>();try{
   var dir=Path.Combine(Path.GetDirectoryName(target),"ChanelSip-events");if(!Directory.Exists(dir)||(File.GetAttributes(dir)&FileAttributes.ReparsePoint)!=0)return result;
   string key=String.Join(":",p.Key.Split(':').Take(2));
   foreach(var file in Directory.GetFiles(dir,"*.evt").OrderByDescending(x=>x).Take(128)){
    long ticks;var name=Path.GetFileName(file);
    if(!Int64.TryParse(name.Split('-')[0],out ticks)||ticks<DateTime.UtcNow.AddHours(-12).Ticks||ticks>DateTime.UtcNow.AddSeconds(2).Ticks)continue;
    var info=new FileInfo(file);if(info.Length>256||(info.Attributes&FileAttributes.ReparsePoint)!=0)continue;
    var a=File.ReadAllText(file,Encoding.ASCII).Split('|');
    if(a.Length==3&&a[0]==key&&HookKinds.Contains(a[1])&&Regex.IsMatch(a[2],"^[a-f0-9]{64}$"))result.Add(new CallEvent{Time=ticks,Kind=a[1],Caller=a[2]});
   }
  }catch{return new List<CallEvent>();}
  return result.OrderBy(x=>x.Time).ToList();
 }
 static bool FinishedEvents(List<CallEvent> events){
  if(events.Count==0||events.Last().Kind!="end")return false;
  var pending=new HashSet<string>();foreach(var e in events){if(e.Kind=="end")pending.Remove(e.Caller);else pending.Add(e.Caller);}
  return pending.Count==0&&events.Any(e=>e.Kind!="end"&&e.Caller==events.Last().Caller);
 }
 static bool IdleStatus(string status){return status=="online"||status=="registered"||status=="ready"||status=="offline"||status=="unregistered"||status=="disconnected";}
 static IntPtr AnySibling(Panel p,int id,string cls){IntPtr end;if(!p.Controls.TryGetValue(1055,out end))return IntPtr.Zero;var a=p.Children.Where(h=>GetParent(h)==GetParent(end)&&GetDlgCtrlID(h)==id&&ClassName(h)==cls&&SameOwner(h,p.Pid)).ToList();return a.Count==1?a[0]:IntPtr.Zero;}
 static bool EmptyDialer(Panel p){var combo=AnySibling(p,1078,"ComboBox");if(combo==IntPtr.Zero)return false;var ed=Windows(p.Pid,combo).Where(h=>ClassName(h)=="Edit").ToList();if(ed.Count!=1)return false;IntPtr r;var text=new StringBuilder(64);return ReadText(ed[0],0x000D,new IntPtr(text.Capacity),text,2,600,out r)!=IntPtr.Zero&&text.Length==0;}
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode)] static extern uint GetPrivateProfileInt(string section,string key,int defaultValue,string file);
 static bool SingleMode(string target){return GetPrivateProfileInt("Settings","singleMode",0,Path.Combine(Path.GetDirectoryName(target),"InfinitySip.ini"))==1;}
 static bool RecoverIdleControls(Panel p,string target){
  if(!SingleMode(target)||!MainPanel(p)||ConfigurationOpen(p)||!IdleStatus(Status(p))||!EmptyDialer(p)||!EndButton(p))return false;
  // Only repair the local dialer's visibility after a matching engine callback, never from a timer or from command delivery.
  var events=ReadEvents(p,target);if(!FinishedEvents(events)||DateTime.UtcNow.Ticks-events.Last().Time<TimeSpan.FromMilliseconds(800).Ticks||DateTime.UtcNow.Ticks-events.Last().Time>TimeSpan.FromSeconds(12).Ticks)return false;
  var call=AnySibling(p,1022,"Button");IntPtr end;if(call==IntPtr.Zero||!p.Controls.TryGetValue(1055,out end))return false;
  var check=ReadEvents(p,target);if(!FinishedEvents(check)||check.Last().Time!=events.Last().Time||!IdleStatus(Status(p))||!EmptyDialer(p))return false;
  // A persistent per-event marker prevents repeatedly repairing the same stale event during a subsequent call.
  var marker=Path.Combine(Path.GetDirectoryName(target),"ChanelSip-events",events.Last().Time.ToString()+".repaired");
  try{using(var mark=new FileStream(marker,FileMode.CreateNew,FileAccess.Write,FileShare.None)){} }catch{return false;}
  // Do not reveal the main window; only repair its two child controls.
  ShowWindowAsync(end,0);ShowWindowAsync(call,8);
  for(int i=0;i<5;i++){System.Threading.Thread.Sleep(50);if(!EndButton(p)&&VisibleWithin(call,p.Root)){p.Active=false;return true;}}
  return false;
 }
 static bool EndButton(Panel p){IntPtr h;return p.Controls.TryGetValue(1055,out h)&&SameOwner(h,p.Pid)&&IsWindowEnabled(h)&&VisibleWithin(h,p.Root)&&ClassName(h)=="Button";}
 // MFC receives BN_CLICKED via WM_COMMAND without activating the main window.
 static bool NotifyButton(Panel p,IntPtr button,int id){
  IntPtr parent=GetParent(button),result;
  if(!SameOwner(parent,p.Pid)||!SameOwner(button,p.Pid)||GetDlgCtrlID(button)!=id||ClassName(button)!="Button"||!IsWindowEnabled(button)||!VisibleWithin(button,p.Root))return false;
  return SendMessageTimeout(parent,0x0111,new IntPtr(id),button,2,1200,out result)!=IntPtr.Zero;
 }
 static void Dial(Panel p,string number){
  if(!CanDial(p,Status(p))||!ValidNumber(number))throw new InvalidOperationException();
  var combo=Sibling(p,1078,"ComboBox");var btn=Sibling(p,1022,"Button");
  var edit=Windows(p.Pid,combo).Where(h=>ClassName(h)=="Edit"&&IsWindowEnabled(h)&&SameOwner(h,p.Pid)).ToList();
  if(edit.Count!=1)throw new InvalidOperationException();
  IntPtr result;var check=new StringBuilder(32);
  if(SendText(edit[0],0x000C,IntPtr.Zero,number,2,800,out result)==IntPtr.Zero||ReadText(edit[0],0x000D,new IntPtr(check.Capacity),check,2,800,out result)==IntPtr.Zero||check.ToString()!=number||EndButton(p))throw new InvalidOperationException();
  if(!NotifyButton(p,btn,1022))throw new InvalidOperationException();
 }

 [StructLayout(LayoutKind.Sequential)] struct FlashInfo {public uint size;public IntPtr hwnd;public uint flags,count,timeout;}
 [DllImport("user32.dll")] static extern bool FlashWindowEx(ref FlashInfo f);
 static bool VisibleWithin(IntPtr h,IntPtr root){for(int i=0;i<32&&h!=IntPtr.Zero;i++,h=GetParent(h)){if(h==root)return true;if((GetWindowLong(h,-16)&0x10000000)==0)return false;}return false;}
 static bool ForegroundNative(Panel p){uint pid;GetWindowThreadProcessId(GetForegroundWindow(),out pid);return pid==(uint)p.Pid;}
 // Keep the verified main window in the tray; do not terminate the process.
 static bool Background(Panel p){
  if(!SameOwner(p.Root,p.Pid)||!MainPanel(p)||ConfigurationOpen(p))return false;
  var f=new FlashInfo{size=(uint)Marshal.SizeOf(typeof(FlashInfo)),hwnd=p.Root,flags=0};FlashWindowEx(ref f);
  if(!IsWindowVisible(p.Root))return true;
  ShowWindowAsync(p.Root,0);
  for(int i=0;i<5;i++){System.Threading.Thread.Sleep(50);if(!IsWindowVisible(p.Root))return true;}
  return false;
 }
 static string ClassName(IntPtr h){var s=new StringBuilder(128);GetClassName(h,s,s.Capacity);return s.ToString();}
 static bool Exact(Process p,string target){
  try{if(p.SessionId!=Process.GetCurrentProcess().SessionId)return false;
   string actual=Path.GetFullPath(p.MainModule.FileName);if(target!=null&&!String.Equals(actual,target,StringComparison.OrdinalIgnoreCase))return false;
   using(var s=File.OpenRead(actual))using(var sha=SHA256.Create())return Expected.Contains(BitConverter.ToString(sha.ComputeHash(s)).Replace("-",""));
  }catch{return false;}
 }
 static List<IntPtr> Windows(int pid,IntPtr root){var list=new List<IntPtr>();EnumProc cb=delegate(IntPtr h,IntPtr d){uint p;GetWindowThreadProcessId(h,out p);if(p==(uint)pid)list.Add(h);return true;};if(root==IntPtr.Zero)EnumWindows(cb,IntPtr.Zero);else EnumChildWindows(root,cb,IntPtr.Zero);return list;}
 sealed class Panel{public IntPtr Root;public Dictionary<int,IntPtr> Controls;public List<IntPtr> Children;public int Pid;public bool External;public bool Visible,Active,Full;public string Key;}
 static List<Panel> Panels(string target,bool external){
  var result=new List<Panel>();
  foreach(var p in Process.GetProcessesByName("InfinitySip"))using(p){if(!Exact(p,target))continue;long started;try{started=p.StartTime.ToUniversalTime().Ticks;}catch{continue;}
   foreach(var root in Windows(p.Id,IntPtr.Zero)){
    var children=Windows(p.Id,root);
    foreach(var g in children.Where(h=>Ids.Contains(GetDlgCtrlID(h))).GroupBy(GetParent)){
     var a=g.ToArray();if(a.GroupBy(GetDlgCtrlID).Any(x=>x.Count()!=1))continue;
     bool full=Ids.All(id=>a.Any(h=>GetDlgCtrlID(h)==id));
     bool endVisible=a.Any(h=>GetDlgCtrlID(h)==1055&&VisibleWithin(h,root)&&IsWindowEnabled(h));
     if(!full&&!endVisible)continue;
     var map=a.ToDictionary(GetDlgCtrlID,h=>h);
     if(map.Any(x=>ClassName(x.Value)!=(x.Key>=1143?"msctls_trackbar32":"Button")))continue;
     if(!endVisible&&(!full||!VisibleWithin(map[1018],root)||!VisibleWithin(map[1019],root)))continue;
     var panel=new Panel{Root=root,Controls=map,Children=children,Pid=p.Id,External=external,Visible=IsWindowVisible(root),Full=full,Key=p.Id.ToString()+":"+started.ToString()+":"+root.ToInt64().ToString()+":"+g.Key.ToInt64().ToString()};panel.Active=EndButton(panel);result.Add(panel);
    }
   }
  }return result;
 }
 // Internal hidden template dialogs may expose enabled buttons too. Never let them compete with a visible phone.
 static List<Panel> PreferFull(List<Panel> items){return items.GroupBy(p=>new{p.Pid,p.Root}).SelectMany(g=>g.Any(x=>x.Full)?g.Where(x=>x.Full):g).ToList();}
 static List<Panel> Select(List<Panel> all,string remembered){
  var visibleActive=PreferFull(all.Where(p=>p.Visible&&p.Active).ToList());
  if(visibleActive.Count>0)return visibleActive;
  var known=all.Where(p=>p.Key==remembered).ToList();
  var visibleFull=all.Where(p=>p.Visible&&p.Full).ToList();
  if(known.Count==1&&known[0].Active){var current=visibleFull.Where(p=>p.Pid==known[0].Pid).ToList();if(current.Count>0)return current;return known;}
  if(visibleFull.Count>0)return visibleFull;
  if(known.Count==1&&known[0].Full)return known;
  // A hidden window that was never identified must not be used for destructive actions.
  return new List<Panel>();
 }
 // Only the selected, hash-verified executable may be identified while hidden.
 static List<Panel> SelectBackground(List<Panel> all,string remembered,bool selected){
  if(selected){
   var main=all.Where(p=>MainPanel(p)).ToList();
   if(main.Count==1)return main;
   if(main.Count>1){var known=main.Where(p=>p.Key==remembered).ToList();return known.Count==1?known:new List<Panel>();}
  }
  return Select(all,remembered);
 }
 static int SelfTest(){
  var real=new Panel{Pid=1,Root=new IntPtr(10),Key="real",Visible=true,Active=true,Full=true};
  var template=new Panel{Pid=1,Root=new IntPtr(20),Key="template",Visible=false,Active=true,Full=true};
  var partial=new Panel{Pid=1,Root=new IntPtr(10),Key="partial",Visible=true,Active=true};
  var other=new Panel{Pid=2,Root=new IntPtr(30),Key="other",Visible=true,Active=true,Full=true};
  if(Select(new List<Panel>{template,real,partial},"").Single()!=real) return 2;
  if(Select(new List<Panel>{real,other,template},"").Count!=2)return 3;
  real.Visible=false;
  if(Select(new List<Panel>{template,real},"real").Single()!=real)return 4;
  if(Select(new List<Panel>{template,real},"").Count!=0)return 5;
  real.Active=false;real.Visible=true;
  if(Select(new List<Panel>{template,real},"").Single()!=real)return 6;
  real.Visible=false;
  if(Select(new List<Panel>{template,real},"real").Single()!=real)return 7;
  if(!ValidNumber("+12345678901")||!ValidNumber("5550101234")||ValidNumber("555;123")||ValidNumber("123")||ValidNumber("sip:user@example.com"))return 8;
  var visibleIdle=new Panel{Pid=1,Root=new IntPtr(40),Key="idle",Visible=true,Active=false,Full=true};
  real.Active=true;real.Visible=false;
  if(Select(new List<Panel>{real,visibleIdle},"real").Single()!=visibleIdle)return 9;
  var a=new Panel{Pid=1,Root=new IntPtr(10),Key="1:123:10:20"};
  var b=new Panel{Pid=1,Root=new IntPtr(10),Key="1:123:10:21"};
  var wrong=new Panel{Pid=1,Root=new IntPtr(10),Key="1:456:10:21"};
  if(!SameRoot(a,b)||SameRoot(a,wrong))return 10;
  if(Encoding.Unicode.GetString(HangupPayload())!="/hangupall\0"||HangupPayload().Length!=22)return 11;
  var ev=new List<CallEvent>{new CallEvent{Kind="start",Caller="a"},new CallEvent{Kind="end",Caller="a"}};
  if(!FinishedEvents(ev))return 12;ev.Add(new CallEvent{Kind="incoming",Caller="b"});if(FinishedEvents(ev))return 13;ev.Add(new CallEvent{Kind="end",Caller="a"});if(FinishedEvents(ev))return 14;
  if(CallerKey("+5550101234")!=CallerKey("sip:5550101234@example.test")||CallerKey("bad input !")!=""||CallerKey("agent_01")=="")return 15;
  Console.WriteLine("Phone selection, event isolation and manual number regression tests passed");return 0;
 }
 static object Pattern(Panel p,int id,AutomationPattern pattern){try{IntPtr h;if(!p.Controls.TryGetValue(id,out h)||!IsWindowEnabled(h)||!VisibleWithin(h,p.Root))return null;object o;return AutomationElement.FromHandle(h).TryGetCurrentPattern(pattern,out o)?o:null;}catch{return null;}}
 static string Status(Panel p){var states=new HashSet<string>();Action<string> add=s=>{var m=Regex.Match(s??"",@"^\s*(Connected|Calling|Online|Offline|Ringing|Disconnected|Connecting|Registered|Unregistered|Ready|Busy)\b",RegexOptions.IgnoreCase);if(m.Success)states.Add(m.Groups[1].Value.ToLowerInvariant());};
  foreach(var h in p.Children.Where(h=>ClassName(h)=="msctls_statusbar32"))try{var a=AutomationElement.FromHandle(h);add(a.Current.Name);foreach(AutomationElement n in a.FindAll(TreeScope.Descendants,Condition.TrueCondition))add(n.Current.Name);}catch{}
  foreach(var x in new[]{"connected","calling","ringing","connecting","busy","registered","online","unregistered","offline","disconnected","ready"})if(states.Contains(x))return x;return "unknown";
 }
 static bool EndConfirmed(Panel p){if(p.Active||EndButton(p))return false;string s=Status(p);return s=="online"||s=="registered"||s=="ready"||s=="offline"||s=="unregistered"||s=="disconnected"||s=="busy";}
 static bool SameRoot(Panel a,Panel b){return a.Root==b.Root&&SameProcess(a,b);}
 static bool SameProcess(Panel a,Panel b){return a.Pid==b.Pid&&String.Join(":",a.Key.Split(':').Take(2))==String.Join(":",b.Key.Split(':').Take(2));}
 // Never restore or activate a window for a call action.
 static bool ClickEnd(Panel p){IntPtr h;return EndButton(p)&&p.Controls.TryGetValue(1055,out h)&&NotifyButton(p,h,1055);}
 [StructLayout(LayoutKind.Sequential)] struct CopyData {public IntPtr Kind;public int Bytes;public IntPtr Data;}
 static byte[] HangupPayload(){return Encoding.Unicode.GetBytes("/hangupall\0");}
 // MicroSIP command forwarding: dwData=1, null-terminated UTF-16 command.
 // Send only to the verified, selected process; do not start another executable or activate a window.
 static bool SendHangupCommand(Panel p,List<Panel> all,string target,out string diagnostic){
  diagnostic="SIP-DESTINO";
  if(p.External)return false;
  using(var proc=Process.GetProcessById(p.Pid)){if(!Exact(proc,target))return false;}
  var roots=Windows(p.Pid,IntPtr.Zero).Where(h=>ClassName(h)=="SIP"&&GetWindow(h,4)==IntPtr.Zero&&SameOwner(h,p.Pid)).Distinct().ToList();
  if(roots.Count!=1||!SameOwner(roots[0],p.Pid))return false;
  diagnostic="SIP-ENVIO";
  byte[] bytes=HangupPayload();IntPtr payload=Marshal.AllocHGlobal(bytes.Length),header=IntPtr.Zero,result;
  try{
   Marshal.Copy(bytes,0,payload,bytes.Length);
   var cd=new CopyData{Kind=new IntPtr(1),Bytes=bytes.Length,Data=payload};
   header=Marshal.AllocHGlobal(Marshal.SizeOf(typeof(CopyData)));
   Marshal.StructureToPtr(cd,header,false);
   // A zero receiver result is valid; only the SendMessageTimeout transport result is tested.
   bool sent=SendMessageTimeout(roots[0],0x004A,IntPtr.Zero,header,2,2500,out result)!=IntPtr.Zero;
   diagnostic=sent?"SIP-RECIBIDO":"SIP-ENVIO-"+Marshal.GetLastWin32Error().ToString();
   return sent;
  }finally{if(header!=IntPtr.Zero)Marshal.FreeHGlobal(header);Marshal.FreeHGlobal(payload);}
 }
 static bool ConfigurationOpen(Panel p){
  if(!IsWindowEnabled(p.Root))return true;
  return Windows(p.Pid,IntPtr.Zero).Any(h=>h!=p.Root&&IsWindowVisible(h)&&ClassName(h)=="#32770"&&GetWindow(h,4)==p.Root);
 }
 static int? Level(Panel p,int id){try{var x=Pattern(p,id,RangeValuePattern.Pattern) as RangeValuePattern;if(x==null)return null;var v=x.Current;if(v.IsReadOnly||v.Minimum!=0||v.Maximum!=100)return null;return (int)Math.Round(v.Value);}catch{return null;}}
 static bool? Mute(Panel p,int id){try{var x=Pattern(p,id,TogglePattern.Pattern) as TogglePattern;if(x==null||x.Current.ToggleState==ToggleState.Indeterminate)return null;return x.Current.ToggleState==ToggleState.On;}catch{return null;}}
 static void Step(Panel p,int id,int delta){var x=Pattern(p,id,RangeValuePattern.Pattern) as RangeValuePattern;if(x==null)throw new InvalidOperationException();var v=x.Current;if(v.IsReadOnly||v.Minimum!=0||v.Maximum!=100)throw new InvalidOperationException();int desired=(int)Math.Round(Math.Max(0,Math.Min(100,v.Value+delta)));IntPtr result;uint pid;IntPtr hwnd=p.Controls[id];GetWindowThreadProcessId(hwnd,out pid);if(pid!=(uint)p.Pid||SendMessageTimeout(hwnd,1024+34,IntPtr.Zero,new IntPtr(desired),2,800,out result)==IntPtr.Zero)throw new InvalidOperationException();}
 static void Toggle(Panel p,int id){var x=Pattern(p,id,TogglePattern.Pattern) as TogglePattern;if(x==null)throw new InvalidOperationException();x.Toggle();}
 static void Print(object data){Console.WriteLine(new JavaScriptSerializer().Serialize(data));}
 [MTAThread] static int Main(string[] args){
  try{
   int hook=Array.IndexOf(HookNames,Path.GetFileNameWithoutExtension(System.Reflection.Assembly.GetExecutingAssembly().Location));if(hook>=0)return RecordHook(args,hook);
   if(args.Length==1&&args[0]=="--self-test")return SelfTest();
   if(args.Length!=5)throw new ArgumentException();string target=Path.GetFullPath(args[0]);if(!String.Equals(Path.GetFileName(target),"InfinitySip.exe",StringComparison.OrdinalIgnoreCase))throw new ArgumentException();
   string action=args[1];int approvedPid=0;Int32.TryParse(args[2],out approvedPid);
   if(action=="probe"){int count=0;bool own=false;foreach(var proc in Process.GetProcessesByName("InfinitySip"))using(proc){try{if(proc.SessionId!=Process.GetCurrentProcess().SessionId)continue;count++;if(Exact(proc,target))own=true;}catch{count++;}}Print(new{available=false,reason="probe",processCount=count,ownRunning=own});return 0;}
   var all=Panels(args[3]=="selected"?target:null,false);
   string remembered=args[4];
   var candidates=SelectBackground(all,remembered,args[3]=="selected");
   // Identification is read-only: never show the hidden window.
   if(candidates.Count!=1){Print(new{available=false,reason=candidates.Count>1?"ambiguous":all.Count>0?"identify-panel":"no-visible-panel"});return 0;}
   // A user action must target exactly the panel from the last state response.
   if(action!="state"&&action!="background"&&action!="identify"&&candidates[0].Key!=remembered){Print(new{available=false,reason="panel-changed"});return 0;}
   var p=candidates[0];using(var proc=Process.GetProcessById(p.Pid)){p.External=!Exact(proc,target);}
   var status=Status(p);
   if(action!="state"&&action!="background"&&action!="identify"&&p.External&&approvedPid!=p.Pid){Print(new{available=false,reason="external-confirmation"});return 0;}
   bool backgroundOk=false,actionOk=true;string hangupDiagnostic="";
   switch(action){
    case "state":if(args[3]=="selected"&&!p.External)RecoverIdleControls(p,target);break;
    case "identify":break;
    case "dial":Dial(p,Console.ReadLine());break;
    case "show":
     ShowWindowAsync(p.Root,9);
     actionOk=false;
     for(int i=0;i<15;i++){if(IsWindowVisible(p.Root)||ConfigurationOpen(p)){actionOk=true;break;}System.Threading.Thread.Sleep(100);}
     break;
    case "background":if(!p.External||approvedPid==p.Pid)backgroundOk=Background(p);break;
    case "hangup":
     actionOk=false;
     if(EndConfirmed(p)){actionOk=true;hangupDiagnostic="SIP-YA-FINALIZADO";break;}
     // The integrated engine handles hangup in its own command dispatcher.
     // External linked installations retain the existing per-button path.
     if(args[3]=="selected"&&!p.External){if(!SendHangupCommand(p,all,target,out hangupDiagnostic))break;}
     else {if(!ClickEnd(p)){hangupDiagnostic="SIP-CONTROL";break;}hangupDiagnostic="SIP-RECIBIDO";}
     int idleCount=0;
     for(int i=0;i<30;i++){
      System.Threading.Thread.Sleep(125);
      var next=SelectBackground(Panels(args[3]=="selected"?target:null,false),p.Key,args[3]=="selected");
      if(next.Count!=1||!SameProcess(p,next[0])){idleCount=0;continue;}
      var updated=next[0];updated.External=p.External;p=updated;
      if(args[3]=="selected"&&!p.External)RecoverIdleControls(p,target);
      if(EndConfirmed(p)){if(++idleCount>=2){actionOk=true;hangupDiagnostic="SIP-FINALIZADO";break;}}else idleCount=0;
     }
     if(!actionOk&&hangupDiagnostic=="SIP-RECIBIDO")hangupDiagnostic="SIP-SIN-CONFIRMAR";
     break;
    case "mic":Toggle(p,1018);break;
    case "speaker":Toggle(p,1019);break;
    case "volumeUp":Step(p,1144,5);break;
    case "volumeDown":Step(p,1144,-5);break;
    case "micUp":Step(p,1143,5);break;
    case "micDown":Step(p,1143,-5);break;
    default:throw new ArgumentException();
   }
   // Visibility is managed separately by the browser.
   var callEvents=args[3]=="selected"&&!p.External?ReadEvents(p,target):new List<CallEvent>();
   var lastEvent=callEvents.LastOrDefault();
   var lastBegin=lastEvent==null?null:callEvents.LastOrDefault(e=>e.Kind!="end"&&e.Caller==lastEvent.Caller&&e.Time<=lastEvent.Time);
   Print(new{available=true,eventKind=lastEvent==null?"":lastEvent.Kind,eventAt=lastEvent==null?0:(lastEvent.Time-621355968000000000L)/10000,eventCaller=lastEvent==null?"":lastEvent.Caller,eventStartedAt=lastBegin==null?0:(lastBegin.Time-621355968000000000L)/10000,eventIdle=args[3]=="selected"&&!p.External&&SingleMode(target)&&FinishedEvents(callEvents),panelKey=p.Key,external=p.External,pid=p.Pid,foregroundNative=ForegroundNative(p),windowVisible=IsWindowVisible(p.Root),configurationOpen=ConfigurationOpen(p),backgroundOk=backgroundOk,status=Status(p),canHangup=EndButton(p),canDial=CanDial(p,Status(p))&&!EndButton(p),speakerLevel=Level(p,1144),micLevel=Level(p,1143),speakerMuted=Mute(p,1019),micMuted=Mute(p,1018),hangupDiagnostic=hangupDiagnostic,actionOk=actionOk});return 0;
  }catch{Print(new{available=false,reason="native-unavailable"});return 1;}
 }
}
