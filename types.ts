export interface AnalizaGaz {
  _id: {
    senzor: string;
    gaz: string;
  };
  tip_gaz: string;
  senzor_id: string;
  medie_concentratie: number;
  medie_pm2_5: number;
  nivel_risc: 'CRITIC' | 'MODERAT' | 'SCAZUT';
  ultima_actualizare: string;
}

export interface Senzor {
  _id: string; // ID manual, ex: "S-005"
  locatie: string;
  tip: 'Industrial' | 'Urban' | 'Rezidential';
  activ: boolean;
}

export interface ApiResponse {
  succes: boolean;
  data: AnalizaGaz[];
  timestamp: string;
}

export interface ApiSenzoriResponse {
  succes: boolean;
  data: Senzor[];
}