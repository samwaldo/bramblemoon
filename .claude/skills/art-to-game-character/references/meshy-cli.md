# Running the Meshy command-line tool from a Claude cloud session

Seen with meshy-cli 0.4.0 in November 2026. Check `--help` if a flag is refused; the tool changes.

## The command

Every call needs the sandbox's proxy settings in front:

```bash
NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt npm exec --yes --package=meshy-cli@0.4.0 -- meshy <args> --format json --no-update-check
```

## Signing in

Since 29 November 2026 Sam's Meshy API key is saved on the cloud environment as a network secret for `api.meshy.ai`:
the proxy adds it to every request, so nobody has to approve a sign-in. The command-line tool still wants a key of its
own, so each new session gives it a stand-in once (the proxy replaces it with the real one):

1. `meshy auth login --with-key msy_proxy_injected_placeholder_0000000000`
2. `meshy balance` (free) confirms it. `curl https://api.meshy.ai/openapi/v1/balance` works too, with no key at all.

Never write the real key anywhere. Elsewhere (no saved key), the old way still works: `meshy auth login --device`
prints a short code that the account owner approves at https://www.meshy.ai/oauth/device within about ten minutes.

## Network

The environment must allow `api.meshy.ai`, `www.meshy.ai` and `assets.meshy.ai`. Finished files are served from
`assets.meshy.ai`; without it the model builds and then cannot be downloaded (the proxy answers 403).

## Useful commands

- `meshy make <image> --dry-run`: a free estimate of the cost.
- `meshy image-to-3d create ...`: the model. Add `--async` to get the task id straight away and poll with `meshy get`.
- `meshy rigging create --model-url <file or URL> --height-meters <m>`: accepts a local `.glb`; humanoids only.
- `meshy download ...`: fetches a finished task's files (see its `--help` for the resource names).
- `--save-json <file>` on a create command keeps the full answer, including task ids, for the credits record.

## Costs seen

| What | Credits |
|---|---|
| Textured model from one picture, standard | 30 |
| Model from several pictures | 30 |
| Smart-topology (low-poly) model | 15 |
| Rigging, with walking and running clips | 5 |
