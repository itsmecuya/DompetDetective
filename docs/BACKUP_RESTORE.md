# Backup & Restore Guide (`DDENC2` & Schema v1/v2)

Dompet Detective protects your financial records with zero-knowledge passphrase encryption and pre-restore rollback protection across both Web PWA and Android.

---

## 1. Exporting a Backup

1. Open **Profile -> Encrypted Vault Backup & Restore**.
2. Choose **Encrypted (`DDENC2` · Recommended)** or **Standard JSON (`SHA-256` verified)**.
3. When encrypting, enter a memorable passphrase or tap **Generate Recovery Key (`DDVK-...`)** and store it safely offline.
   - *Zero-knowledge guarantee:* Neither the passphrase nor your recovery key is ever saved anywhere by Dompet Detective.
4. Before finalizing export, the WebCrypto / JCA engine runs a **roundtrip self-test** on the encrypted payload to ensure the exported file is readable.

---

## 2. Importing & Restoring a Backup

1. Select your `.json` backup file inside **Profile -> Restore Backup**.
2. If the file uses the `DDENC2` envelope, enter your passphrase or `DDVK` Recovery Key to unlock and preview record counts (`wallets`, `transactions`, `budgets`, `goals`, `debts`).
3. Choose a restore strategy:
   - **Safe Merge:** Preserves unrelated local records while merging newer timestamps (`updatedAtIso`) and respecting delete tombstones (`deletedAtIso`).
   - **Full Replace:** Replaces active vault records to mirror the backup file cleanly.
4. **Automatic Rollback Snapshot:** Before touching existing records, Dompet Detective writes a pre-restore rollback snapshot into **IndexedDB** (`Web`) or **PreRestoreSnapshotStore** (`Android`). If anything looks unexpected, tap **Undo Last Restore** immediately.

---

## 3. Technical Format Compatibility

| Field | Schema v1 | Schema v2 (Current) |
|---|---|---|
| Legacy Transactions, Budgets, Goals, Debts, XP | Supported | Supported |
| Multi-Wallet Accounts & Transfers | Auto-migrated to default wallet | Full native support |
| Split Items, Refunds & Recurring Rules | Optional | Full native support |
| Tombstone Deletions (`deletedAtIso`) | N/A | Deterministic 2-way merge |
| Cross-Platform Web <-> Android `DDENC2` | Compatible | Compatible |
