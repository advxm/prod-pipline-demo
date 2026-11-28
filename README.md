# Production Pipeline Demo

A deliberately small Express application for practicing a production-style pipeline:

`git push` → GitHub Actions tests → Docker image → GHCR → Oracle VPS → Caddy HTTPS

## 1. Run locally

Requirements: Node.js 24+ and Docker.

```bash
npm ci
npm test
npm start
```

Open <http://localhost:3000> and <http://localhost:3000/health>.

Test the production image:

```bash
docker build -t production-pipeline-demo .
docker run --rm -p 3000:3000 production-pipeline-demo
```

## 2. Create the GitHub repository

Create an empty repository named `production-pipeline-demo`, then run:

```bash
git init
git add .
git commit -m "Build production deployment pipeline"
git branch -M main
git remote add origin git@github.com:YOUR_GITHUB_USERNAME/production-pipeline-demo.git
git push -u origin main
```

The workflow tests every pull request. A push to `main` also publishes these images:

- `ghcr.io/YOUR_GITHUB_USERNAME/production-pipeline-demo:latest`
- `ghcr.io/YOUR_GITHUB_USERNAME/production-pipeline-demo:sha-FULL_COMMIT_SHA`

The workflow publishes both `linux/amd64` and `linux/arm64` variants, then deploys
the immutable commit tag rather than `latest`. This supports ARM-based Oracle
Ampere instances as well as ordinary x86 servers.

## 3. Prepare the Oracle VPS

Create an Ubuntu VPS. In both the Oracle Cloud network security rules and the server firewall, allow:

- TCP 22 from your IP (SSH)
- TCP 80 from the internet (HTTP and certificate validation)
- TCP and UDP 443 from the internet (HTTPS and HTTP/3)

Copy this repository to the server temporarily, inspect the bootstrap script, then run:

```bash
sudo bash deploy/bootstrap-ubuntu.sh
```

Log out and back in. Confirm that `docker version` and `docker compose version` work without `sudo`.

Place the deployment files on the server and create its environment file:

```bash
cd /opt/pipeline-demo
cp deploy/compose.yaml deploy/Caddyfile .
cp deploy/.env.example .env
```

Edit `/opt/pipeline-demo/.env`. Start with `DOMAIN=:80`. After DNS points to the VPS, replace it with a real hostname such as `app.example.com`; Caddy will then provision HTTPS.

If the GHCR package is private, create a GitHub classic personal access token with only `read:packages`, then log in once on the VPS:

```bash
echo 'YOUR_READ_ONLY_TOKEN' | docker login ghcr.io -u YOUR_GITHUB_USERNAME --password-stdin
```

Alternatively, make the package public after its first publish so the VPS can pull it without credentials.

## 4. Configure SSH deployment

Create a dedicated Ed25519 key on your own machine:

```bash
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ./github-actions-deploy
```

Add the public key to the VPS deployment user's `~/.ssh/authorized_keys`. Put the private key in GitHub, never in the repository.

In GitHub, open **Settings → Environments**, create `production`, then add these environment secrets:

| Secret | Value |
| --- | --- |
| `VPS_HOST` | VPS public IP or hostname |
| `VPS_USER` | Non-root deployment user |
| `VPS_PORT` | Usually `22` |
| `VPS_SSH_KEY` | Entire private Ed25519 key |
| `VPS_KNOWN_HOSTS` | Verified SSH host-key line |

Generate the host-key line from a trusted connection and compare its fingerprint with the key shown directly on the VPS before saving it:

```bash
ssh-keyscan -p 22 YOUR_VPS_IP
```

Do not use `StrictHostKeyChecking=no`; the stored host key prevents machine-in-the-middle connections.

## 5. First deployment

Before the first automated deployment, ensure `/opt/pipeline-demo` belongs to the deployment user. Push a small change to `main`, then watch **GitHub → Actions → CI and deploy**.

The deployment uploads `compose.yaml` and `Caddyfile`, pulls the commit-specific image, recreates containers, and waits for Docker health checks. Inspect the VPS with:

```bash
cd /opt/pipeline-demo
docker compose ps
docker compose logs --tail=100
```

## Rollback

Find a previously published `sha-FULL_COMMIT_SHA` tag and run on the VPS:

```bash
cd /opt/pipeline-demo
export APP_IMAGE=ghcr.io/YOUR_GITHUB_USERNAME/production-pipeline-demo:sha-FULL_COMMIT_SHA
docker compose pull app
docker compose up -d --wait app
```

## Security notes

- Use a non-root SSH account and disable password login after confirming key access.
- Restrict SSH to your IP when possible.
- Protect the GitHub `production` environment if you want manual deployment approval.
- Keep the GHCR pull token read-only.
- Pin third-party GitHub Actions to full commit SHAs before treating this as a high-assurance production system.
- Regularly update Node, Caddy, Docker, dependencies, and action versions.
