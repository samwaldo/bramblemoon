# Running the Meshy command-line tool from a Claude cloud session

Seen with meshy-cli 0.4.0 in November 2026. Check `--help` if a flag is refused; the tool changes.

## The command

Every call needs the sandbox's proxy settings in front:

```bash
NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt npm exec --yes --package=meshy-cli@0.4.0 -- meshy <args> --format json --no-update-check
```

## Signing in

The sign-in lives only in the container, so a new session starts signed out.

1. `meshy auth login --device` prints a short code.
2. The owner approves it at https://www.meshy.ai/oauth/device. The code lasts about ten minutes, so start the login
   only when the person is there to approve it.
3. `meshy auth status` and `meshy balance` confirm it and cost nothing.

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
