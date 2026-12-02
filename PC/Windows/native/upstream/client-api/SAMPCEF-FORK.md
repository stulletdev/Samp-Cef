# Samp Cef R5 adapter

Base: https://github.com/zottce/samp-client-api commit d497ffad4903d9cc3f02869c744c3c3d96217cbb (ZOTTCE).

R5 addresses and packed layouts: BlastHackNet/SAMP-API, multiver commit 6d4db99ab41f19d1a6a7c6cd48f5878bd1e14b62, directory 0.3.7-R5-1. Reference authors LUCHARE, Northn, BlastHack Team; their attribution is retained in the reference checkout and release notices. This is a local adapter, not an upstream claim of R5 support.

R5 has different pool ordering and player layouts: it is NOT treated as R3. Recognition is limited to the exact tested input DLL fingerprint and PE profile. Runtime/gameplay validation is required; the adapter is experimental until that test is completed.
