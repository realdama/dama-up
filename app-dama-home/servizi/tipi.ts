export type Comando = {
  k: string; t: "interruttore" | "cursore" | "scelta" | "colore" | "pulsanti" | "ptz"; n: string;
  min?: number; max?: number; step?: number; u?: string; stile?: string; extra?: boolean; opz?: { v: any; n: string }[];
};
export type Disp = {
  id: string; servizio: string; rif: string; nome: string; marca: string; tipo: string; stanza?: string;
  online: boolean; stato: Record<string, any>; comandi: Comando[]; mappa: any;
};
