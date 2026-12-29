[Console]::OutputEncoding=[Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask=([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op,$type){$t=$asTask.MakeGenericMethod($type).Invoke($null,@($op));[void]$t.Wait(3000);$t.Result}
$M=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
$Props=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime]
$Ras=[Windows.Storage.Streams.IRandomAccessStreamWithContentType,Windows.Storage.Streams,ContentType=WindowsRuntime]
$read=[System.IO.WindowsRuntimeStreamExtensions].GetMethod('AsStreamForRead',[type[]]@([Windows.Storage.Streams.IInputStream,Windows.Storage.Streams,ContentType=WindowsRuntime]))
# Volume apenas da sessão de áudio do Spotify (Core Audio do Windows)
Add-Type -TypeDefinition @"
using System;using System.Runtime.InteropServices;using System.Diagnostics;
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IEnum{void a();void Default(int flow,int role,out IDev d);}
[Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDev{void Activate(ref Guid iid,int ctx,IntPtr p,[MarshalAs(UnmanagedType.IUnknown)] out object o);}
[Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMgr{void a();void b();void Sessions(out IList l);}
[Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IList{void Count(out int n);void Get(int i,[MarshalAs(UnmanagedType.IUnknown)] out object s);}
[Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ICtl{void a();void b();void c();void d();void e();void f();void g();void h();void i();void j();void k();void Pid(out uint p);}
[Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IVol{void Set(float v,ref Guid ctx);void Get(out float v);}
[ComImport,Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class Devices{}
public static class SpotifyVolume{
 public static int Run(int set){
  IDev dev;((IEnum)(new Devices())).Default(0,1,out dev);
  Guid iid=typeof(IMgr).GUID;object o;dev.Activate(ref iid,23,IntPtr.Zero,out o);
  IList list;((IMgr)o).Sessions(out list);int n;list.Count(out n);int result=-1;
  for(int i=0;i<n;i++){try{object s;list.Get(i,out s);uint pid;((ICtl)s).Pid(out pid);
    if(Process.GetProcessById((int)pid).ProcessName!="Spotify")continue;
    IVol v=(IVol)s;Guid g=Guid.Empty;if(set>=0)v.Set(set/100f,ref g);float now;v.Get(out now);result=(int)Math.Round(now*100);}catch{}}
  return result;
 }
}
"@
# Ecrã inteiro: a janela ativa ocupa exatamente um monitor. Devolve esse monitor em píxeis, ou nada
Add-Type -TypeDefinition @"
using System;using System.Text;using System.Runtime.InteropServices;
public static class FullScreen{
 struct R{public int L,T,R_,B;}struct MI{public int size;public R mon,work;public uint flags;}
 [DllImport("user32.dll")]static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
 [DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")]static extern bool GetWindowRect(IntPtr h,out R r);
 [DllImport("user32.dll")]static extern IntPtr MonitorFromWindow(IntPtr h,uint f);
 [DllImport("user32.dll")]static extern bool GetMonitorInfoW(IntPtr m,ref MI i);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int GetClassNameW(IntPtr h,StringBuilder s,int n);
 public static string Get(){
  SetThreadDpiAwarenessContext((IntPtr)(-4));IntPtr h=GetForegroundWindow();R r;if(h==IntPtr.Zero||!GetWindowRect(h,out r))return "";
  StringBuilder c=new StringBuilder(80);GetClassNameW(h,c,80);
  if(Array.IndexOf(new[]{"Progman","WorkerW","Windows.UI.Core.CoreWindow","XamlExplorerHostIslandWindow","ForegroundStaging"},c.ToString())>=0)return "";
  MI i=new MI();i.size=Marshal.SizeOf(typeof(MI));if(!GetMonitorInfoW(MonitorFromWindow(h,2),ref i))return "";R m=i.mon;
  return r.L==m.L&&r.T==m.T&&r.R_==m.R_&&r.B==m.B?m.L+","+m.T+","+(m.R_-m.L)+","+(m.B-m.T):"";
 }
}
"@
$full=''
$mgr=Await ($M::RequestAsync()) $M
$in=New-Object IO.StreamReader([Console]::OpenStandardInput())
$line=$in.ReadLineAsync();$key='';$art=''
while($true){
 try{$f=[FullScreen]::Get();if($f -ne $full){$full=$f;[Console]::WriteLine('{"full":"'+$f+'"}')}}catch{}
 try{
  $s=$mgr.GetSessions() | Where-Object {$_.SourceAppUserModelId -like '*Spotify*'} | Select-Object -First 1
  if($line.IsCompleted){
   if($null -eq $line.Result){break}
   if($line.Result -like 'vol:*'){[void][SpotifyVolume]::Run([int]$line.Result.Substring(4))}
   elseif($s){switch($line.Result){'toggle'{[void](Await ($s.TryTogglePlayPauseAsync()) ([bool]))}'next'{[void](Await ($s.TrySkipNextAsync()) ([bool]))}'prev'{[void](Await ($s.TrySkipPreviousAsync()) ([bool]))}}}
   $line=$in.ReadLineAsync()
  }
  if($s){
   $p=Await ($s.TryGetMediaPropertiesAsync()) $Props
   if("$($p.Title)|$($p.Artist)" -ne $key){
    $key="$($p.Title)|$($p.Artist)";$art=''
    try{$st=$read.Invoke($null,@((Await ($p.Thumbnail.OpenReadAsync()) $Ras)));$m=New-Object IO.MemoryStream;$st.CopyTo($m);$art=[Convert]::ToBase64String($m.ToArray())}catch{$key=''}
   }
   $t=$s.GetTimelineProperties();$play="$($s.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing'
   $pos=$t.Position.TotalSeconds;if($play){$pos+=([DateTimeOffset]::Now-$t.LastUpdatedTime).TotalSeconds}
   $o=@{title=$p.Title;artist=$p.Artist;playing=$play;pos=$pos;len=$t.EndTime.TotalSeconds;art=$art}
  }else{$o=@{}}
  try{$o.vol=[SpotifyVolume]::Run(-1)}catch{$o.vol=-1}
  [Console]::WriteLine((ConvertTo-Json $o -Compress))
 }catch{[Console]::WriteLine('{}')}
 [void]$line.Wait(500)
}
