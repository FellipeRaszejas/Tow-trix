# Como Rodar (Windows)

## Pré-requisitos

| Ferramenta | Versão | Conferir |
|---|---|---|
| Node.js | 20.19+ ou 22.12+ | `node -v` |
| JDK | 21 | `java -version` |
| Maven | 3.9+ | `mvn -v` |
| PostgreSQL | 16+ (local) **ou** Docker Desktop | `psql --version` / `docker -v` |

## 1. Banco

**Opção A — PostgreSQL instalado:** crie o usuário e os bancos (ver [[Banco de Dados|Banco-de-Dados]]).

**Opção B — Docker:**
```powershell
docker compose up -d     # cria towtrix e towtrix_test (usuário/senha: towtrix)
```

## 2. Backend

Crie `backend/.env`. Ele está no `.gitignore` e **não** vai para o repositório:
```
DB_PASSWORD=sua_senha
```

**Pelo VS Code:** crie `.vscode/launch.json` na raiz do projeto para o botão Run carregar o `.env`:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "java",
      "name": "Tow-trix backend",
      "request": "launch",
      "mainClass": "com.towtrix.TowTrixApplication",
      "projectName": "tow-trix-backend",
      "envFile": "${workspaceFolder}/backend/.env"
    }
  ]
}
```

**Pelo terminal:**
```powershell
cd backend
$env:DB_PASSWORD = "sua_senha"
mvn spring-boot:run        # http://localhost:8080
```

O Flyway aplica as migrações sozinho na subida. Para testar:
```powershell
curl.exe http://localhost:8080/api/scores/best
```

## 3. Frontend

```powershell
cd frontend
npm install
npm run dev                # http://localhost:5173
```

## Problemas comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| `FATAL: autenticação do tipo senha falhou para o usuário "..."` | O usuário não existe ou a senha está errada | Crie o usuário `towtrix` e confira o `DB_PASSWORD` |
| `database "towtrix" does not exist` | O banco não foi criado | `CREATE DATABASE towtrix OWNER towtrix;` |
| HUD mostra "servidor offline" | O backend não está rodando | Suba o backend e clique em "tentar de novo" |
| Erro de CORS no console | O frontend está numa porta diferente de 5173 | Ajuste `CORS_ALLOWED_ORIGINS` |
| Flyway: `checksum mismatch` | Uma migração antiga foi editada | Desfaça a edição e crie uma migração nova |
| VS Code lento no Git / "No such branch: master" | Existe um `.git` na pasta do usuário (`C:\Users\<você>\.git`) | Renomeie essa pasta para desativar o repositório acidental |
