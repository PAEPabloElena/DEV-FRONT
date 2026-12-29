import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ClasificacionMetadato {
  id: number;
  codigoCompeticion: string;
  codigoGrupo: string;
  jornada: number;
  competicion: string;
  grupo: string;
  fechaJornada: string;
}

export interface ClasificacionRegistro {
  id: number;
  estado: string;
  sesionOk: string;
  competicion: string;
  codigoCompeticion: string;
  grupo: string;
  codigoGrupo: string;
  tipoCompeticion: string;
  jornada: number;
  fechaJornada: string;
  color: string;
  posicion: number;
  urlImagen: string;
  codeEquipo: string;
  nombre: string;
  jugados: number;
  ganados: number;
  perdidos: number;
  empatados: number;
  penaltis: number;
  golesFavor: number;
  golesContra: number;
  jugadosCasa: number;
  ganadosCasa: number;
  empatadosCasa: number;
  ganadosPenaltiCasa: number;
  perdidosCasa: number;
  jugadosFuera: number;
  ganadosFuera: number;
  empatadosFuera: number;
  ganadosPenaltiFuera: number;
  perdidosFuera: number;
  puntos: number;
  puntosSancion: number;
  puntosLocal: number;
  puntosVisitante: number;
  mostrarCoeficiente: number;
  coeficiente: string;
  rachaJson: string;
  host: string;
  promocionesJson: string;
}

export interface FiltrosClasificacion {
  codigoCompeticion: string;
  codigoGrupo: string;
  jornada: number;
}

@Injectable({ providedIn: 'root' })
export class ClasificacionService {
  private readonly http = inject(HttpClient);

  getMetadatos(): Observable<ClasificacionMetadato[]> {
    return this.http.get<ClasificacionMetadato[]>(
      `${environment.apiUrl}/api/Clasificacion/metadatos`,
    );
  }

  getClasificacion(filtros: FiltrosClasificacion): Observable<ClasificacionRegistro[]> {
    return this.http.get<ClasificacionRegistro[]>(`${environment.apiUrl}/api/Clasificacion`, {
      params: {
        codigoCompeticion: filtros.codigoCompeticion,
        codigoGrupo: filtros.codigoGrupo,
        jornada: filtros.jornada,
      },
    });
  }

  actualizar(id: number, registro: unknown): Observable<void> {
    return this.http.put<void>(`${environment.apiUrl}/api/Clasificacion/${id}`, registro);
  }
}
