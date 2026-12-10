@echo off
chcp 65001 >nul
title Instalar - Atualizar DMOS
setlocal
set "ORIGEM=%~dp0"
set "DESTINO=%LOCALAPPDATA%\AtualizarDMOS"

if not exist "%ORIGEM%python\python.exe" (
  echo.
  echo  Parece que o arquivo ainda esta dentro do ZIP.
  echo  Feche esta janela, clique com o botao direito em "Atualizar-DMOS.zip",
  echo  escolha "Extrair tudo..." e rode o INSTALAR.bat da pasta extraida.
  echo.
  pause
  exit /b 1
)

echo.
echo  Instalando o programa Atualizar DMOS em:
echo    %DESTINO%
echo  (nao precisa de administrador nem de instalar Python)
echo.
robocopy "%ORIGEM%." "%DESTINO%" /MIR /NFL /NDL /NJH /NJS /NP /XF INSTALAR.bat >nul
if errorlevel 8 (
  echo  Nao consegui copiar os arquivos. Feche o programa Atualizar DMOS se estiver aberto e tente de novo.
  pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$d='%DESTINO%'; Get-ChildItem -LiteralPath $d -Recurse -File | Unblock-File -ErrorAction SilentlyContinue;" ^
  "$w=New-Object -ComObject WScript.Shell;" ^
  "foreach($p in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))){" ^
  "  $s=$w.CreateShortcut((Join-Path $p 'Atualizar DMOS.lnk'));" ^
  "  $s.TargetPath=(Join-Path $d 'Atualizar DMOS.bat'); $s.WorkingDirectory=$d;" ^
  "  $s.IconLocation=(Join-Path $d 'python\python.exe')+',0'; $s.Description='Programa de Ideias - atualizar pelo DMOS'; $s.Save() }"

echo.
echo  Pronto! Foi criado o atalho "Atualizar DMOS" na area de trabalho e no menu Iniciar.
echo  Pode apagar o ZIP e a pasta extraida da pasta Downloads.
echo.
choice /c SN /m " Abrir o programa agora"
if errorlevel 2 exit /b 0
start "" "%DESTINO%\Atualizar DMOS.bat"
