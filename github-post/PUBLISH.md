# Como publicar

Não consegui publicar diretamente daqui: o diretório `D:\Samp Cef` **não é um repositório Git** e o `gh` está instalado, mas **sem login**. Abaixo está o passo a passo exato. Se você fizer o `gh auth login`, posso executar o restante.

## 0. O que vai para o GitHub

| Arquivo | Onde usar |
|---|---|
| `github-post/POST.md` | Texto completo do anúncio (GitHub Discussion em *Announcements*, ou corpo de uma Release). Contém as capturas. |
| `github-post/README.md` | Versão polida do README, pronta para leitura dentro de `github-post/`. |
| `github-post/README-root.md` | A mesma versão, com caminhos de imagem ajustados: **copie para a raiz como `README.md`**. |
| `github-post/RELEASE-NOTES.md` | Corpo da Release `v0.1.0`. |
| `github-post/SOCIAL.md` | Textos curtos para X, LinkedIn e Reddit. |
| `github-post/assets/*.png` | Capturas desktop. Foram copiadas de `.impeccable/review/` para uma pasta versionável — a original está no `.gitignore`. **Não incluí captura de outra plataforma**, que não está pronta. |

Antes de commitar, confira o que será versionado. O `.gitignore` já exclui `downloads/`, `tools/toolchains/`, `tools/qa/node_modules/`, `PC/Windows/launcher/node_modules/`, `PC/Windows/dist/`, `PC/Windows/native/redist/`, `PC/Windows/native/packages/`, `PC/Windows/native/upstream/target/`, `PC/Windows/native/upstream/third_party/`, `GamemodeTest/server/` e `*.log`. Ou seja: fontes, docs, scripts e capturas entram; binários baixados e dependências não.

## 1. Autenticar

```powershell
gh auth login
# GitHub.com → HTTPS → Login with web browser → copie o código e autorize
gh auth status
```

## 2. Inicializar o repositório

```powershell
cd 'D:\Samp Cef'
git init
git status --short
git add -A
git commit -m "Samp Cef v0.1.0: base de desenvolvimento"
```

> Ajuste a mensagem do commit se quiser. O `git status --short` antes do `add` serve para conferir se não entrou nada indevido (credenciais, binários grandes, logs).

## 3. Criar o repositório remoto e enviar

```powershell
gh repo create Samp-Cef --public --source=. --remote=origin --push
```

Se o nome já existir na sua conta, use `gh repo create <OWNER>/Samp-Cef --public --source=. --remote=origin --push` ou crie pelo site e depois:

```powershell
git remote add origin https://github.com/<OWNER>/<REPO>.git
git push -u origin HEAD
```

## 4. Publicar o post de anúncio

Abra o repositório no GitHub → **Discussions** → **New discussion** → categoria *Announcements* → título:

> **Samp Cef v0.1.0 — interfaces web dentro do SA-MP, controladas pela gamemode**

Cole o conteúdo de `github-post/POST.md`. Atenção: links de imagem relativos (`assets/...`) funcionam em um `.md` dentro do repo, mas **não renderizam no corpo de uma Discussion**. Gere uma versão com URLs absolutos depois do push:

```powershell
$raw = 'https://raw.githubusercontent.com/<OWNER>/<REPO>/main/github-post/assets/'
(Get-Content github-post/POST.md -Raw).Replace('assets/', $raw) | Set-Content github-post/POST-DISCUSSION.md
```

Cole `POST-DISCUSSION.md` na Discussion. Confira se o branch padrão é `main` (se for `master`, troque na URL).

Alternativa por CLI, já com `POST-DISCUSSION.md` criado e o `category_id` obtido pela API:

```powershell
$body = Get-Content github-post/POST-DISCUSSION.md -Raw
gh api "repos/<OWNER>/<REPO>/discussions" -f title="Samp Cef v0.1.0 — interfaces web dentro do SA-MP" -f body="$body" -f category_id=<ID>
```

## 5. Publicar a Release

```powershell
gh release create v0.1.0 `
  --title "Samp Cef v0.1.0 — primeira base de desenvolvimento" `
  --notes-file github-post/RELEASE-NOTES.md
```

A Release não precisa anexar os PNGs: as imagens já estão no repositório e são exibidas pelo README.

## 6. Divulgar

Pegue os textos de `github-post/SOCIAL.md` para X, LinkedIn e Reddit. Substitua `<link do repositório>` pela URL real. Mantenha o trecho honesto sobre a validação — ele evita expectativa errada e é parte da proposta do projeto.

## Checklist rápido

- [ ] `gh auth status` mostra a conta correta
- [ ] `git status --short` sem binários/credenciais indevidos
- [ ] `github-post/README-root.md` copiado para a raiz como `README.md`
- [ ] Push concluído e README renderizando as três capturas
- [ ] Discussion criada com `POST-DISCUSSION.md` (imagens com URL absoluta)
- [ ] Release `v0.1.0` criada com `RELEASE-NOTES.md`
- [ ] Textos de `SOCIAL.md` publicados com o link real
