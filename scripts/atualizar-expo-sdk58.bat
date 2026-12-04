@echo off
chcp 65001 >nul
cd /d "%~dp0..\jcha_app"
echo.
echo === 1/5 Atualizando o Expo para o SDK 58 ===
call npx expo install expo@^58.0.0
if errorlevel 1 goto erro
echo.
echo === 2/5 Ajustando as bibliotecas para o SDK 58 ===
call npx expo install --fix
if errorlevel 1 goto erro
echo.
echo === 3/5 Verificando o projeto (expo-doctor, pode levar 1 minuto) ===
call npx --yes expo-doctor > "%~dp0..\atualizacao-expo.txt" 2>&1
type "%~dp0..\atualizacao-expo.txt"
echo.
echo === 4/5 Verificando o TypeScript ===
call npx tsc --noEmit >> "%~dp0..\atualizacao-expo.txt" 2>&1
if errorlevel 1 echo [AVISO] O TypeScript encontrou erros. Veja atualizacao-expo.txt
echo.
echo === 5/5 Reconstruindo a imagem do front no Docker ===
cd /d "%~dp0.."
docker compose --profile front build --no-cache frontend
if errorlevel 1 goto erro
echo.
echo ===========================================
echo  Pronto! Para abrir o QR Code, rode:
echo  docker compose --profile front run --rm --service-ports frontend npx expo start --tunnel
echo ===========================================
pause
exit /b 0
:erro
echo.
echo [ERRO] A atualizacao parou. Copie as mensagens acima e mande para o Claude.
pause
exit /b 1
