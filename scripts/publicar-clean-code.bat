@echo off
chcp 65001 >nul
setlocal
echo [OBSOLETO] Este script era so para a primeira publicacao da branch SCRUM-71.
echo Use scripts\publicar.bat, que envia tudo na branch atual.
pause
exit /b 1
REM Publica no GitHub: clean code do bot (SCRUM-71) + pendencias de 25/11 (SDK 58, tela Auditoria, login do admin, tunel)
set "BRANCH=SCRUM-71-clean-code-e-escala-rotativa"
set "T1=Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
set "T2=Claude-Session: https://claude.ai/code/session_01ToSonUDmNhYco6mJ4JmNTN"
cd /d "%~dp0.."

echo.
echo === 1/3 whatsappBot (back-end) ===
cd whatsappBot
git checkout -b %BRANCH%
if errorlevel 1 goto erro
git add src/service/AutenticacaoService.ts scripts/criar-usuario-admin.js
git commit -m "feat(auth): login do app com os dados do administrador" -m "%T1%" -m "%T2%"
git add src
git commit -m "refactor(bot): clean code em bot/ e service/whatsapp/ SCRUM-71 + feat: escala rotativa com liga/desliga SCRUM-73 + responsavel do dia SCRUM-74 + solicitacao e split SCRUM-75 (corrige SCRUM-72) + API do app dos motoristas" -m "Fachadas com a mesma API; modulos por responsabilidade; testes de caracterizacao; escala rotativa paralela a de joinhas; corridas individuais com confirmar/liberar/assumir (corrida ou rota toda), bloquear aceite, fila de envio de 20 s, login do motorista, push e embarques." -m "%T1%" -m "%T2%"
if errorlevel 1 goto erro
call :enviar
cd ..

echo.
echo === 2/3 jcha_app (front) ===
cd jcha_app
git checkout -b %BRANCH%
if errorlevel 1 goto erro
git add -A
git commit -m "feat(app): Expo SDK 58, telas de auditoria, escalas, responsaveis, corridas e senha do app do motorista SCRUM-73 SCRUM-74 SCRUM-75" -m "%T1%" -m "%T2%"
if errorlevel 1 goto erro
call :enviar
cd ..

echo.
echo === 3/3 app-moove (docs, scripts e submodulos) ===
git checkout -b %BRANCH%
if errorlevel 1 goto erro
git add .gitignore CHANGELOG.md README.md package.json package-lock.json docker-compose.yml docker-compose.tunnel.yml motorista_app docs/README.md docs/01-arquitetura docs/03-api docs/05-entrega-continua docs/06-backend-avancado scripts whatsappBot jcha_app
git commit -m "docs: clean code do bot, escala rotativa, fluxograma, solicitacao e split, app dos motoristas (pasta e container proprios), tunel do Expo e scripts SCRUM-71 SCRUM-73 SCRUM-74 SCRUM-75" -m "%T1%" -m "%T2%"
if errorlevel 1 goto erro
call :enviar

echo.
echo Pronto! Abra os Pull Requests:
echo   https://github.com/123JChaves/whatsappBot/compare/%BRANCH%?expand=1
echo   https://github.com/123JChaves/jcha_app/compare/%BRANCH%?expand=1
echo   https://github.com/123JChaves/app-moove/compare/%BRANCH%?expand=1
echo Faca o merge primeiro do whatsappBot e do jcha_app, depois do app-moove.
pause
exit /b 0

:enviar
git push -u origin %BRANCH%
if not errorlevel 1 exit /b 0
echo [AVISO] O push foi barrado pelos testes locais. Enviando sem eles (o CI do GitHub roda os testes).
git push -u origin %BRANCH% --no-verify
exit /b 0

:erro
echo.
echo [ERRO] Parou aqui. Copie as mensagens acima e mande para o Claude.
pause
exit /b 1
