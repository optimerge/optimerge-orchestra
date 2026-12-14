# Distimerge portability kit

This is the calculation-only packaging of Distimerge v0.3.0 for chat products with skill imports. The generated JavaScript and offline HTML use the original engine and embedded calendar data, not a new reading algorithm. The chat edition requires a supported JavaScript/Node.js execution environment to run within an AI; if unavailable, calculate with the offline HTML and paste only the result you choose to share. The local HTML makes no external network requests, does not persist input, and does not require registration. It is not an online service.

Build from the canonical source with `python3 toolkits/distimerge-portable/build.py` from the repository root. Verify calculations against the original engine. The chat ZIP uses only the manifest, single calculator, supported text references, and required notices. The full skill is separately packaged for compatible agents. See the [Japanese guide](../../skills/distimerge/README.md) and [English guide](../../skills/distimerge/README.en.md).

Both the canonical version and bundled outputs include MIT permissions. The embedded solar-term table comes from lunar-javascript 1.7.7; retain THIRD-PARTY-LICENSE.txt.
