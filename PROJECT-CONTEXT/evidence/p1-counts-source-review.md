# P1-02B-2 · six parent counts: source review

2026-11-14, read-only. No tracked changes, downloads or live census lookup. Exact archived source bytes were compared with the existing2026-10-28 manifest SHA and the derived catalogue. All six counts are acceptable **as a frozen confirmed-membership snapshot**, not a current discovery claim or a count derived from displayed meshes.

| Parent | Count | asOf / retrievedAt | Primary provenance URL | Frozen sourceId |
|---|---:|---|---|---|
|earth|1|2026-10-28|https://science.nasa.gov/moon/facts/|nasa-moon|
|mars|2|2026-10-28|https://ssd.jpl.nasa.gov/sats/discovery.html|jpl-discovery|
|jupiter|115|2026-10-28|https://ssd.jpl.nasa.gov/sats/discovery.html|jpl-discovery|
|saturn|293|2026-10-28|https://ssd.jpl.nasa.gov/sats/discovery.html|jpl-discovery|
|uranus|29|2026-10-28|https://ssd.jpl.nasa.gov/sats/discovery.html|jpl-discovery|
|neptune|16|2026-10-28|https://ssd.jpl.nasa.gov/sats/discovery.html|jpl-discovery|

## Evidence and provenance

`data/raw-snapshots/satellites-2026-10-28/nasa-moon.html` explicitly identifies the Moon as Earth's sole natural satellite. Its exact SHA is `5ed1280879c4d56b596e7fcddb02b16ab973649e5762452f695c9cc71fa2894a`. Do not derive Earth's count from the JPL table: that discovery page does not include the Moon, by design.

`jpl-discovery.html` has explicit family headers Mars2/Jupiter115/Saturn293/Uranus29/Neptune16. The page states its IAU-recognized membership policy. Its exact SHA is `4836d801269036704bcc685000d198d92a3eb36dc9622b298b3e7c94d8c0daa5`. Each header count equals both the parsed count of frozen confirmed identities for that host and `satellites-2026-10-28.json.hosts[].count`; all six source SHA checks and membership tallies pass. These exact sources already exist in the repo; no new external evidence is needed for this scope.

Both `satellites.knownCount` and `satellites.knownCountAsOf` should carry field-level provenance to the corresponding primary URL and retrievedAt2026-10-28. A useful note identifies the frozen file/manifest sourceId and clarifies IAU-recognized membership on the snapshot date. The date is source-snapshot date, not implementation/review date2026-11-14, website dateModified, or the last moon's discovery year.

## Semantics to preserve

- Include unnamed/provisionally designated identities that are **confirmed/recognized in the frozen catalogue**. Lack of an official name does not imply unconfirmed. Conversely, a provisional trajectory alone must not be counted without the approved membership evidence.
- `knownCount` is a source membership count, not number of currently rendered spheres/points, quality-qualified models, texture sets, moons with known radii, or moons with full orbital rows. S2009S1 remains counted in Saturn293 despite its no-orbit schematic representation.
- `featured` happens to equal full frozen membership after E5, but it remains a presentation subset relation. Do not replace count provenance with `featured.length`; equality today is a consistency check, not a scientific source or a permanent schema identity.
- Do not count the API's unfiltered `confirmed=all` result or rely on JPL ephemeris delivery headline counts. The existing catalogue builder filters membership correctly. Do not add newly announced bodies or alter465 membership while accepting these six known counts.
- Other seven hosts are outside this correction: retain Mercury/Venus zero with their original dates and the previously accepted five dwarf-host counts. A different historical date with the same zero is not an inconsistency requiring silent refresh.

## Test / generated-document impact

1. `src/tests/unit/catalogue.test.ts` currently asserts Jupiter knownCount null plus TODO. This is now an obsolete expectation after the source is accepted. Replace it with exact count/date/provenance and/or frozen-source consistency tests; retain the legitimate Sun/null and Mercury/Venus tests.
2. **Historical168 TODO test:** `src/tests/unit/atlas-audit.test.ts` snapshots Triton and the16 old moon records, but still uses live parent bodies. Removing six knownCount TODO strings will otherwise reduce the historical count from168 to162. Freeze the six exact parent-before records (prefer before editing; exact pre-change HEAD blobs if needed), then use those baselines for historical auditing. Do not lower168 or invent replacement TODOs. Current audit counts should reflect six truly closed TODOs.
3. Six `knownCount` and six `knownCountAsOf` null leaves close together: expected current `declaredTodos` decrease6 and `missingFields` decrease12. The old TODOs name only knownCount, so the6 formerly undeclared date-null gaps also disappear. Observed pre-count audit totals1637/6609/104 should become **1631 declared TODO /6597 null fields /98 undeclared nulls** if this is the only change. Confirm actual regenerated audit rather than hardcoding totals without review.
4. Remove only the six obsolete count TODO strings and add only the two relevant provenance fields per parent. Other physical/environment/orbital TODOs and values must stay unchanged. Model/radius/orbit/visual data are outside scope.
5. `scripts/check-satellites.ts` generates a README sentence saying historical knownCount was not rewritten and remains a separate P1-02B task. Update that generated wording for this completed six-count acceptance, then run `satellites:update` and verify its numerical catalogue/identities remain byte-equivalent. Updating the generated README by hand alone will fail drift checks.
6. `scripts/check-atlas.ts`/`atlas:update` regenerate readiness/gaps and will detect stale generated outputs. `scripts/system-audit.ts` records `storedKnownCount`/`storedCountAsOf` in each family; its stored audit changes for these six hosts and must be regenerated. Existing membership/featured checks remain applicable; source-specific count/date guard is useful because the generic schema only insists a nonnull count has some date.
7. Keep existing frozen snapshots and all legacy orbital generators/checkers untouched. Their baseline-before files remain historical evidence, not current knownCount assertions. New count guards should reject count/date/source drift without silently overwriting any other scientific fields.

Acceptance recommendation: proceed with1/2/115/293/29/16 and date2026-10-28 using the primary sources above. No new live-census update or scientific-orbit/visual changes are justified by this review.
