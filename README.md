# Nuvemshop react frontend template for External Apps

![License](https://img.shields.io/badge/license-MIT-blue)

Welcome to the repository for the interface of Nuvemshop initial app templates using React. This repository serves as a submodule for specific app templates, providing a starting point for development.

## Developer Resources

Here you will find essential resources to kickstart Nuvemshop app development:

- [Introduction to Nuvemshop Apps](https://dev.nuvemshop.com.br/en/docs/getting-started)
- [App Authentication](https://dev.nuvemshop.com.br/en/docs/applications/overview#authenticating-your-application)
- [Nexo](https://dev.nuvemshop.com.br/en/docs/developer-tools/nexo)
- [Nimbus](https://dev.nuvemshop.com.br/en/docs/developer-tools/nimbus)
- [Nuvemshop API Library Documentation](https://dev.nuvemshop.com.br/en/docs/developer-tools/nuvemshop-api/)

## Configuring the project

This frontend requires the cookie-session backend from [standalone Node template PR #6](https://github.com/TiendaNube/tiendanube-app-standalone-template-node/pull/6). Deploy the backend first; older versions do not implement `/auth/session` and are not compatible.

- When running the frontend application you will find a step-by-step guide for the integration of your application to be carried out successfully.

  ![Configuration step 1](./docs/config-step-1.png "configuration step 1")

- Enter the application settings requested by the guide. These public settings are saved in `localStorage`; never enter the client secret or an access token here.

  ![Configuration step 2](./docs/config-step-2.png "configuration step 2")

  You must enter the name of your application, the client ID of your application which can be found in the Partner Portal in the application details section and finally the API address field which is the address where your API is running .

- In the Partner Portal, set the OAuth redirect URL to **`<API_URL>/auth/install`** (for example `http://localhost:8000/auth/install`), pointing to the backend. The frontend no longer accepts OAuth callbacks or exchanges authorization codes.

- Configure the backend's `FRONTEND_URL` to the frontend's full URL (for example `http://localhost:5173`) and follow its README for session secrets and Redis setup. The backend uses this URL for its redirect after authorization and its credentialed CORS allowlist.

- Use HTTPS for both applications in production and host them on the **same site**, such as `app.example.com` and `api.example.com`. The backend uses `SameSite=Lax` cookies: unrelated frontend/API domains do not work. For local development, use `localhost` consistently on both sides with different ports; do not mix `localhost` and `127.0.0.1`. The API setting accepts HTTPS, or HTTP on loopback hosts only.

- Follow the installation guide and click **Entrar com Nuvemshop / Ingresar con Tiendanube**. This navigates to the backend's `/auth/login`, which starts OAuth with a session-bound state. After authorization, the backend redirects back and the frontend verifies `/auth/session` before displaying the store's data.

- Your application is now integrated and you can continue developing your app.

  ![Configuration step 5](./docs/config-step-5.png "configuration step 5")

## Session behavior

- The OAuth access token stays on the backend. The browser sends the backend's HttpOnly session cookie using `withCredentials`; no bearer is stored or read by this frontend. Legacy `auth` entries in local and session storage are removed at startup.
- `GET /auth/session` returns only `{ authenticated, user_id, csrf_token }`. The frontend keeps these values in memory. Product writes and `POST /auth/logout` send `X-CSRF-Token`; product reads use the session cookie.
- An expired session (`401`) returns the user to the sign-in screen. Unavailable or incompatible backends show a retryable error. Login is initiated explicitly to avoid redirect loops when cookies cannot be used.
- The **Configuração** menu action first logs out on the backend, then clears the public settings. If logout fails, the settings remain so the user can retry.

## Development and checks

Use Node.js 22.12+ and Corepack with the Yarn version declared in `package.json`:

```sh
corepack yarn install --immutable
corepack yarn start:dev
corepack yarn build
corepack yarn lint
corepack yarn playwright install chromium
corepack yarn test
```

The browser tests build the production bundle, serve it with Vite preview on port 4173, and use a local mock API on port 4174. They exercise real cross-origin cookies/CORS, session restoration, legacy storage cleanup, login navigation, CSRF, expiry, logout, configuration changes and callback instructions. They do not call a merchant store or the real OAuth provider.

A configuração versionada em `.yarnrc.yml` instala as dependências em `node_modules`, evitando incompatibilidades do carregador PnP do Yarn 3.2.2 com o Node.js e as ferramentas de build e testes.

Os testes de segurança também iniciam o servidor de desenvolvimento em loopback e verificam que arquivos `.env` e arquivos fora da pasta permitida continuam bloqueados, inclusive com `?import&raw`. Eles usam apenas arquivos temporários fictícios.

## License

This repository is available as open-source under the terms of the [MIT License](https://opensource.org/license/mit/). Be sure to review and comply with the license guidelines when using this code.
