[Setup]
AppId=RoburJiuJitsuSocial
AppName=Robur Jiu-Jitsu Social
AppVersion=1.0.0
AppPublisher=Robur Jiu-Jitsu
DefaultDirName={localappdata}\Programs\Robur Jiu-Jitsu
DefaultGroupName=Robur Jiu-Jitsu
PrivilegesRequired=lowest
OutputDir=..\output-windows
OutputBaseFilename=Robur-Windows-Setup
SetupIconFile=..\build-windows\Robur.ico
UninstallDisplayIcon={app}\Robur-Jiu-Jitsu.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes

[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[Files]
Source: "..\build-windows\Robur-Jiu-Jitsu.exe"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\Robur Jiu-Jitsu"; Filename: "{app}\Robur-Jiu-Jitsu.exe"
Name: "{autodesktop}\Robur Jiu-Jitsu"; Filename: "{app}\Robur-Jiu-Jitsu.exe"; Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "Criar atalho na area de trabalho"; Flags: unchecked

[Run]
Filename: "{app}\Robur-Jiu-Jitsu.exe"; Description: "Abrir Robur Jiu-Jitsu"; Flags: nowait postinstall skipifsilent
