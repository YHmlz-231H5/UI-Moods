# Acceptance runs

The gates in `tools/` answer "is the library still what it says it is?" — they
run against the repository. This directory answers a different question: **is
the package still installable the way the host guide says it is?**

Nothing here ships with the package, and nothing here runs as part of
`validate`: these are the slow, networked checks — they clone, they install,
they build. A gate that takes ten minutes and needs the network is not a gate;
it is a rehearsal.

| Script | What it rehearses |
| --- | --- |
| `four-install-paths.mjs` | The four ways the host guide says to install the library — a clone, `file:`, `git+file:` and a tarball. Each one is installed for real, and each copy is asked the question a host would ask: does it validate? |

## Running one

```bash
node checks/four-install-paths.mjs
```

It needs `git` and `npm`, and it writes its working directories to a temporary
folder (or wherever the second argument points). The exit code is the verdict:
0 when every path holds, 1 when one of them does not.

The repository it checks is the one this script lives in, unless the first
argument names another.
