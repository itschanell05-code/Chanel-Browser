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
 [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("user32.dll")] static extern bool IsWindowEnabled(IntPtr h);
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
 static void Dial(Panel p,string number){if(!CanDial(p,Status(p))||!ValidNumber(number))throw new InvalidOperationException();var combo=Sibling(p,1078,"ComboBox");var btn=Sibling(p,1022,"Button");var edit=Windows(p.Pid,combo).Where(h=>ClassName(h)=="Edit"&&IsWindowEnabled(h)).ToList();if(edit.Count!=1)throw new InvalidOperationException();object v;if(!AutomationElement.FromHandle(edit[0]).TryGetCurrentPattern(ValuePattern.Pattern,out v))throw new InvalidOperationException();var value=(ValuePattern)v;if(value.Current.IsReadOnly)throw new InvalidOperationException();value.SetValue(number);if(value.Current.Value!=number||!IsWindowEnabled(btn)||!VisibleWithin(btn,p.Root)||Pattern(p,1055,InvokePattern.Pattern)!=null)throw new InvalidOperationException();object call;if(!AutomationElement.FromHandle(btn).TryGetCurrentPattern(InvokePattern.Pattern,out call))throw new InvalidOperationException();((InvokePattern)call).Invoke();}

 [StructLayout(LayoutKind.Sequential)] struct FlashInfo {public uint size;public IntPtr hwnd;public uint flags,count,timeout;}
 [DllImport("user32.dll")] static extern bool FlashWindowEx(ref FlashInfo f);
 static bool VisibleWithin(IntPtr h,IntPtr root){for(int i=0;i<32&&h!=IntPtr.Zero;i++,h=GetParent(h)){if(h==root)return true;if((GetWindowLong(h,-16)&0x10000000)==0)return false;}return false;}
 static bool ForegroundNative(Panel p){uint pid;GetWindowThreadProcessId(GetForegroundWindow(),out pid);return pid==(uint)p.Pid;}
 // Keep the live native window available to its controls, but remove its topmost position.
 static bool Background(Panel p){uint pid;GetWindowThreadProcessId(p.Root,out pid);if(pid!=(uint)p.Pid)return false;var f=new FlashInfo{size=(uint)Marshal.SizeOf(typeof(FlashInfo)),hwnd=p.Root,flags=0};FlashWindowEx(ref f);if(!IsWindowVisible(p.Root))return true;const uint flags=0x0001|0x0002|0x0010|0x0200;bool ok=SetWindowPos(p.Root,new IntPtr(-2),0,0,0,0,flags);return SetWindowPos(p.Root,new IntPtr(1),0,0,0,0,flags)&&ok;}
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
     var panel=new Panel{Root=root,Controls=map,Children=children,Pid=p.Id,External=external,Visible=IsWindowVisible(root),Full=full,Key=p.Id.ToString()+":"+started.ToString()+":"+root.ToInt64().ToString()+":"+g.Key.ToInt64().ToString()};panel.Active=Pattern(panel,1055,InvokePattern.Pattern)!=null;result.Add(panel);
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
  Console.WriteLine("Phone selection and manual number regression tests passed");return 0;
 }
 static object Pattern(Panel p,int id,AutomationPattern pattern){try{IntPtr h;if(!p.Controls.TryGetValue(id,out h)||!IsWindowEnabled(h)||!VisibleWithin(h,p.Root))return null;object o;return AutomationElement.FromHandle(h).TryGetCurrentPattern(pattern,out o)?o:null;}catch{return null;}}
 static string Status(Panel p){var states=new HashSet<string>();Action<string> add=s=>{var m=Regex.Match(s??"",@"^\s*(Connected|Calling|Online|Offline|Ringing|Disconnected|Connecting|Registered|Unregistered|Ready|Busy)\b",RegexOptions.IgnoreCase);if(m.Success)states.Add(m.Groups[1].Value.ToLowerInvariant());};
  foreach(var h in p.Children.Where(h=>ClassName(h)=="msctls_statusbar32"))try{var a=AutomationElement.FromHandle(h);add(a.Current.Name);foreach(AutomationElement n in a.FindAll(TreeScope.Descendants,Condition.TrueCondition))add(n.Current.Name);}catch{}
  foreach(var x in new[]{"connected","calling","ringing","connecting","busy","registered","online","unregistered","offline","disconnected","ready"})if(states.Contains(x))return x;return "unknown";
 }
 static bool EndConfirmed(Panel p){if(p.Active||Pattern(p,1055,InvokePattern.Pattern)!=null)return false;string s=Status(p);return s=="online"||s=="registered"||s=="ready"||s=="offline"||s=="unregistered"||s=="disconnected"||s=="busy";}
 static bool SameRoot(Panel a,Panel b){return a.Root==b.Root&&SameProcess(a,b);}
 static bool SameProcess(Panel a,Panel b){return a.Pid==b.Pid&&String.Join(":",a.Key.Split(':').Take(2))==String.Join(":",b.Key.Split(':').Take(2));}
  // A hidden MFC button may report InvokePattern but ignore its invocation.
 // Restore the verified real window, re-enumerate its controls, then send one native click.
 static Panel WakeForHangup(Panel original,string target){
  if(!original.Visible||IsIconic(original.Root)){
   if(!ShowWindowAsync(original.Root,IsIconic(original.Root)?9:4))return null;
  }
  for(int i=0;i<6;i++){
   System.Threading.Thread.Sleep(100);
   var all=Panels(target,false).Where(q=>SameRoot(original,q)&&q.Visible&&!IsIconic(q.Root)).ToList();
   var active=PreferFull(all.Where(q=>q.Active).ToList());
   if(active.Count==1)return active[0];
   if(active.Count>1)return null;
   var idle=all.Where(q=>q.Full&&EndConfirmed(q)).ToList();
   if(idle.Count==1)return idle[0];
  }
  return null;
 }
 static bool ClickEnd(Panel p){
  IntPtr h,result;uint pid;
  if(!p.Visible||IsIconic(p.Root)||!p.Controls.TryGetValue(1055,out h)||!IsWindowVisible(h)||!IsWindowEnabled(h)||ClassName(h)!="Button"||Pattern(p,1055,InvokePattern.Pattern)==null)return false;
  GetWindowThreadProcessId(h,out pid);if(pid!=(uint)p.Pid)return false;
  SetForegroundWindow(p.Root);
  return SendMessageTimeout(h,0x00F5,IntPtr.Zero,IntPtr.Zero,2,1200,out result)!=IntPtr.Zero;
 }
 static int? Level(Panel p,int id){try{var x=Pattern(p,id,RangeValuePattern.Pattern) as RangeValuePattern;if(x==null)return null;var v=x.Current;if(v.IsReadOnly||v.Minimum!=0||v.Maximum!=100)return null;return (int)Math.Round(v.Value);}catch{return null;}}
 static bool? Mute(Panel p,int id){try{var x=Pattern(p,id,TogglePattern.Pattern) as TogglePattern;if(x==null||x.Current.ToggleState==ToggleState.Indeterminate)return null;return x.Current.ToggleState==ToggleState.On;}catch{return null;}}
 static void Step(Panel p,int id,int delta){var x=Pattern(p,id,RangeValuePattern.Pattern) as RangeValuePattern;if(x==null)throw new InvalidOperationException();var v=x.Current;if(v.IsReadOnly||v.Minimum!=0||v.Maximum!=100)throw new InvalidOperationException();int desired=(int)Math.Round(Math.Max(0,Math.Min(100,v.Value+delta)));IntPtr result;uint pid;IntPtr hwnd=p.Controls[id];GetWindowThreadProcessId(hwnd,out pid);if(pid!=(uint)p.Pid||SendMessageTimeout(hwnd,1024+34,IntPtr.Zero,new IntPtr(desired),2,800,out result)==IntPtr.Zero)throw new InvalidOperationException();}
 static void Toggle(Panel p,int id){var x=Pattern(p,id,TogglePattern.Pattern) as TogglePattern;if(x==null)throw new InvalidOperationException();x.Toggle();}
 static void Print(object data){Console.WriteLine(new JavaScriptSerializer().Serialize(data));}
 [MTAThread] static int Main(string[] args){
  try{
   if(args.Length==1&&args[0]=="--self-test")return SelfTest();
   if(args.Length!=5)throw new ArgumentException();string target=Path.GetFullPath(args[0]);if(!String.Equals(Path.GetFileName(target),"InfinitySip.exe",StringComparison.OrdinalIgnoreCase))throw new ArgumentException();
   string action=args[1];int approvedPid=0;Int32.TryParse(args[2],out approvedPid);
   if(action=="probe"){int count=0;bool own=false;foreach(var proc in Process.GetProcessesByName("InfinitySip"))using(proc){try{if(proc.SessionId!=Process.GetCurrentProcess().SessionId)continue;count++;if(Exact(proc,target))own=true;}catch{count++;}}Print(new{available=false,reason="probe",processCount=count,ownRunning=own});return 0;}
   var all=Panels(args[3]=="selected"?target:null,false);
   string remembered=args[4];
   var candidates=Select(all,remembered);
   if(action=="identify"&&candidates.Count==0){var matches=all.Where(x=>MainPanel(x)).Where(x=>{using(var proc=Process.GetProcessById(x.Pid))return Exact(proc,target);}).ToList();if(matches.Count==1){var picked=matches[0];if(!ShowWindowAsync(picked.Root,4))throw new InvalidOperationException();System.Threading.Thread.Sleep(250);all=Panels(target,false);candidates=Select(all,picked.Key);if(candidates.Count!=1||candidates[0].Key!=picked.Key){Print(new{available=false,reason="identify-panel"});return 0;}}}
   if(candidates.Count!=1){Print(new{available=false,reason=candidates.Count>1?"ambiguous":all.Count>0?"identify-panel":"no-visible-panel"});return 0;}
   // A user action must target exactly the panel from the last state response.
   if(action!="state"&&action!="background"&&action!="identify"&&candidates[0].Key!=remembered){Print(new{available=false,reason="panel-changed"});return 0;}
   var p=candidates[0];using(var proc=Process.GetProcessById(p.Pid)){p.External=!Exact(proc,target);}
   var status=Status(p);var end=Pattern(p,1055,InvokePattern.Pattern) as InvokePattern;
   if(action!="state"&&action!="background"&&action!="identify"&&p.External&&approvedPid!=p.Pid){Print(new{available=false,reason="external-confirmation"});return 0;}
   bool backgroundOk=false,actionOk=true;
   switch(action){
    case "state":break;
    case "identify":break;
    case "dial":Dial(p,Console.ReadLine());break;
    case "show":if(!ShowWindowAsync(p.Root,9))throw new InvalidOperationException();break;
    case "background":if(!p.External||approvedPid==p.Pid)backgroundOk=Background(p);break;
    case "hangup":
     actionOk=false;
     bool wasHidden=!p.Visible||IsIconic(p.Root);
     var restored=WakeForHangup(p,args[3]=="selected"?target:null);
     if(restored==null)break;
     restored.External=p.External;p=restored;
     if(EndConfirmed(p)){actionOk=true;break;}
     if(!ClickEnd(p))break;
     for(int i=0;i<12;i++){
      System.Threading.Thread.Sleep(125);
      var next=Select(Panels(args[3]=="selected"?target:null,false),p.Key);
      if(next.Count!=1||!SameProcess(p,next[0]))continue;
      var updated=next[0];updated.External=p.External;p=updated;
      if(EndConfirmed(p)){actionOk=true;break;}
     }
     if(wasHidden&&actionOk&&!p.External)backgroundOk=Background(p);
     break;
    case "mic":Toggle(p,1018);break;
    case "speaker":Toggle(p,1019);break;
    case "volumeUp":Step(p,1144,5);break;
    case "volumeDown":Step(p,1144,-5);break;
    case "micUp":Step(p,1143,5);break;
    case "micDown":Step(p,1143,-5);break;
    default:throw new ArgumentException();
   }
   if(action!="state"&&action!="background"&&action!="show"&&action!="identify"&&action!="hangup")backgroundOk=Background(p);
   Print(new{available=true,panelKey=p.Key,external=p.External,pid=p.Pid,foregroundNative=ForegroundNative(p),backgroundOk=backgroundOk,status=Status(p),canHangup=Pattern(p,1055,InvokePattern.Pattern)!=null,canDial=CanDial(p,Status(p))&&Pattern(p,1055,InvokePattern.Pattern)==null,speakerLevel=Level(p,1144),micLevel=Level(p,1143),speakerMuted=Mute(p,1019),micMuted=Mute(p,1018),actionOk=actionOk});return 0;
  }catch{Print(new{available=false,reason="native-unavailable"});return 1;}
 }
}
