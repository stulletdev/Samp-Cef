#ifndef AppSource
  #error AppSource is required
#endif
#ifndef AppVersion
  #define AppVersion "0.1.0"
#endif
[Setup]
AppId={{7840A6D8-6287-4C43-BA52-8CAB1258E617}
AppName=Samp Cef
AppVersion={#AppVersion}
AppPublisher=Samp Cef
DefaultDirName={localappdata}\Programs\Samp Cef
DefaultGroupName=Samp Cef
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\PC\Windows\dist\installer
OutputBaseFilename=SampCef-Setup-{#AppVersion}
SetupIconFile=..\PC\Windows\launcher\src\assets\icon.ico
UninstallDisplayIcon={app}\SampCef.exe
Compression=lzma2/fast
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes
RestartApplications=no
DisableProgramGroupPage=yes

[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[Tasks]
Name: "desktopicon"; Description: "Criar atalho na área de trabalho"; Flags: checkedonce

[Files]
Source: "{#AppSource}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{userprograms}\Samp Cef"; Filename: "{app}\SampCef.exe"; WorkingDir: "{app}"; AppUserModelID: "SampCef.Launcher"
Name: "{userdesktop}\Samp Cef"; Filename: "{app}\SampCef.exe"; WorkingDir: "{app}"; Tasks: desktopicon; AppUserModelID: "SampCef.Launcher"

[Run]
Filename: "{app}\SampCef.exe"; Description: "Abrir Samp Cef"; Flags: nowait postinstall skipifsilent
