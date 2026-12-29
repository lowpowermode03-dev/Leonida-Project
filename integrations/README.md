# Upstream engine workspace

This workspace pins Mandy, Clancy, Vodka Continued, Larp More Better and Suspect
alongside the host Leonida project. Each upstream retains its own source,
license, build system and history. The pinned commits are recorded in
engines.json and in Git's submodule entries.

## Setup

From the repository root, initialize the submodules with

```sh
git submodule update --init --recursive
```

The command requires network access to the upstream hosts. Some upstreams
have their own prerequisites and submodules. Consult their build instructions
and the host project's build instructions before building.

The common interface requires Node.js 22 or newer and Git.

```sh
node integrations/engines.mjs list
node integrations/engines.mjs status
node integrations/engines.mjs plan all
node integrations/engines.mjs build mandy --release
node integrations/engines.mjs test leonida
```

Use `build all` or `test all` to run each engine in sequence. The command
stops at the first failure. Cargo builds use the upstream lockfiles and
separate target directories. Host runtime builds use CMake and CTest.
Build artifacts go under the ignored .integration-build directory.
The upstream build systems can require platform SDKs and may download
dependencies. Building a runtime does not provide game files.

## Integration scope

The common interface coordinates independent engine builds and tests.
The host is C++/Vulkan, while the upstream workspaces use Rust and
Direct3D-oriented components. Their runtime APIs, shader representations,
configuration and build formats are not interchangeable. This workspace
does not link the Rust engines into the host runtime or combine their
renderers. Porting individual features requires compatibility work and
hardware testing.

Keep game files, extracted assets, generated shaders, saves and private
diagnostics outside the repository. Follow each upstream's license and
asset policy. To update an upstream, update its submodule commit and
the matching entry in engines.json together, then run the workspace checks.

## Upstreams

| Engine | Workspace |
| --- | --- |
| [Mandy](https://github.com/MandyFR/mandy) | native |
| [Clancy](https://github.com/ka1qux/clancy-larp) | native |
| [Vodka Continued](https://git.gtahub.st/ClemEsBot1/vodka-continued) | native |
| [Larp More Better](https://github.com/larp-more-better/larp-more-better) | root |
| [Suspect](https://github.com/DKSus17/Suspect) | engine |

Each upstream includes its own LICENSE and attribution notices.
