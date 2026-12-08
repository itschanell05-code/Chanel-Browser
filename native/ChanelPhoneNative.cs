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
 const string Expected="0BBC4704194AF6126318844115916F9236A2F22EA12E79EE2B692B7882E4C93A";
 static readonly int[] Ids={1055,1018,1019,1143,1144};
 delegate bool EnumProc(IntPtr hwnd,IntPtr data);
 [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc cb,IntPtr d);
 [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr h,EnumProc cb,IntPtr d);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
 [DllImport("user32.dll")] static extern int GetDlgCtrlID(IntPtr h);
 [DllImport("user32.dll")] static extern IntPtr GetParent(IntPtr h);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")] static extern bool IsWindowEnabled(IntPtr h);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,StringBuilder s,int n);
 static string ClassName(IntPtr h){var s=new StringBuilder(128);GetClassName(h,s,s.Capacity);return s.ToString();}
 static bool Exact(Process p,string target){
  try{if(!String.Equals(Path.GetFullPath(p.MainModule.FileName),target,StringComparison.OrdinalIgnoreCase))return false;
   using(var s=File.OpenRead(target))using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(s)).Replace("-","")==Expected;
  }catch{return false;}
 }
 static List<IntPtr> Windows(int pid,IntPtr root){var list=new List<IntPtr>();EnumProc cb=delegate(IntPtr h,IntPtr d){uint p;GetWindowThreadProcessId(h,out p);if(p==(uint)pid)list.Add(h);return true;};if(root==IntPtr.Zero)EnumWindows(cb,IntPtr.Zero);else EnumChildWindows(root,cb,IntPtr.Zero);return list;}
 sealed class Panel{public IntPtr Root;public Dictionary<int,IntPtr> Controls;public List<IntPtr> Children;}
 static List<Panel> Panels(string target){
  var result=new List<Panel>();
  foreach(var p in Process.GetProcessesByName("InfinitySip"))using(p){if(!Exact(p,target))continue;
   foreach(var root in Windows(p.Id,IntPtr.Zero).Where(IsWindowVisible)){
    var children=Windows(p.Id,root);
    foreach(var g in children.Where(h=>Ids.Contains(GetDlgCtrlID(h))).GroupBy(GetParent)){
     var a=g.ToArray();if(!Ids.All(id=>a.Count(h=>GetDlgCtrlID(h)==id)==1))continue;
     var map=a.ToDictionary(GetDlgCtrlID,h=>h);
     if(!IsWindowVisible(map[1018])||!IsWindowVisible(map[1019]))continue;
     if(Ids.Any(id=>ClassName(map[id])!=(id>=1143?"msctls_trackbar32":"Button")))continue;
     result.Add(new Panel{Root=root,Controls=map,Children=children});
    }
   }
  }return result;
 }
 static object Pattern(Panel p,int id,AutomationPattern pattern){IntPtr h=p.Controls[id];if(!IsWindowEnabled(h)||!IsWindowVisible(h))return null;object o;return AutomationElement.FromHandle(h).TryGetCurrentPattern(pattern,out o)?o:null;}
 static string Status(Panel p){var states=new HashSet<string>();Action<string> add=s=>{var m=Regex.Match(s??"",@"^\s*(Connected|Calling|Online|Offline|Ringing|Disconnected|Connecting|Registered|Unregistered|Ready|Busy)\b",RegexOptions.IgnoreCase);if(m.Success)states.Add(m.Groups[1].Value.ToLowerInvariant());};
  foreach(var h in p.Children.Where(h=>ClassName(h)=="msctls_statusbar32"))try{var a=AutomationElement.FromHandle(h);add(a.Current.Name);foreach(AutomationElement n in a.FindAll(TreeScope.Descendants,Condition.TrueCondition))add(n.Current.Name);}catch{}
  foreach(var x in new[]{"connected","calling","ringing","connecting","busy","registered","online","unregistered","offline","disconnected","ready"})if(states.Contains(x))return x;return "unknown";
 }
 static int? Level(Panel p,int id){var x=Pattern(p,id,RangeValuePattern.Pattern) as RangeValuePattern;if(x==null)return null;var v=x.Current;if(v.IsReadOnly||v.Minimum!=0||v.Maximum!=100)return null;return (int)Math.Round(v.Value);}
 static bool? Mute(Panel p,int id){var x=Pattern(p,id,TogglePattern.Pattern) as TogglePattern;if(x==null||x.Current.ToggleState==ToggleState.Indeterminate)return null;return x.Current.ToggleState==ToggleState.On;}
 static void Step(Panel p,int id,int delta){var x=Pattern(p,id,RangeValuePattern.Pattern) as RangeValuePattern;if(x==null)throw new InvalidOperationException();var v=x.Current;if(v.IsReadOnly||v.Minimum!=0||v.Maximum!=100)throw new InvalidOperationException();x.SetValue(Math.Max(0,Math.Min(100,v.Value+delta)));}
 static void Toggle(Panel p,int id){var x=Pattern(p,id,TogglePattern.Pattern) as TogglePattern;if(x==null)throw new InvalidOperationException();x.Toggle();}
 static void Print(object data){Console.WriteLine(new JavaScriptSerializer().Serialize(data));}
 [MTAThread] static int Main(string[] args){
  try{
   if(args.Length!=2)throw new ArgumentException();string target=Path.GetFullPath(args[0]);if(!String.Equals(Path.GetFileName(target),"InfinitySip.exe",StringComparison.OrdinalIgnoreCase))throw new ArgumentException();
   var panels=Panels(target);if(panels.Count!=1){Print(new{available=false,reason=panels.Count>1?"ambiguous":"no-visible-panel"});return 0;}
   var p=panels[0];string action=args[1];var status=Status(p);var end=Pattern(p,1055,InvokePattern.Pattern) as InvokePattern;
   switch(action){
    case "state":break;
    case "hangup":if(end==null)throw new InvalidOperationException();end.Invoke();break;
    case "mic":Toggle(p,1018);break;
    case "speaker":Toggle(p,1019);break;
    case "volumeUp":Step(p,1144,5);break;
    case "volumeDown":Step(p,1144,-5);break;
    case "micUp":Step(p,1143,5);break;
    case "micDown":Step(p,1143,-5);break;
    default:throw new ArgumentException();
   }
   Print(new{available=true,status=Status(p),canHangup=Pattern(p,1055,InvokePattern.Pattern)!=null,speakerLevel=Level(p,1144),micLevel=Level(p,1143),speakerMuted=Mute(p,1019),micMuted=Mute(p,1018),actionOk=true});return 0;
  }catch{Print(new{available=false,reason="native-unavailable"});return 1;}
 }
}
