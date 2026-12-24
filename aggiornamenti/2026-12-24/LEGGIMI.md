# Aggiornamenti pronti, da pubblicare con il sì del proprietario
Ogni `.patch` si applica dalla radice del ramo dell'app con `git apply --index <file>`; il push sul ramo pubblica l'app.

| App | Ramo | Patch | Prove |
|---|---|---|---|
| Dama Zampa | `claude/bold-edison-21n6ps` | `zampa-vocali.patch` | vocali 35 su 35 |
| Alfanauti Club | `claude/alfanauti-club` | `alfanauti-vocali.patch` | vocali 38 su 38, flusso 53 su 53, notifiche 20 su 20 |
| Dama Work | `claude/fish-auction-supplier-app-e7lj7h` | `work-vocali.patch` | vocali 35 su 35, le 7 prove dell'app |

Alla pubblicazione: alzare il numero di versione di Zampa e Alfanauti e scrivere due righe nel loro `STATO.md`.
