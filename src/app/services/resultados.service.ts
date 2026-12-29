import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface TemporadaResumen {
  id: number;
  temporada: string;
  competicion: string;
  grupo: number;
  totalJornadas: number;
}

export interface ResultadoPartido {
  id: number;
  temporada: string;
  competicion: string;
  grupo: number;
  totalJornadas: number;
  jornada: number;
  fecha: string;
  local: string;
  visitante: string;
  hora: string;
  campo: string;
  resultado: string | null;
}

export interface FiltrosResultados {
  temporada: string;
  competicion: string;
  grupo: number;
  jornada: number;
}

export interface PartidoArrow {
  id: number;
  temporada: string;
  competicion: string;
  grupo: number;
  jornada: number;
  fecha: string;
  local: string;
  visitante: string;
  hora: string;
  campo: string;
  resultado: string | null;
}

export interface PartidosArrowResumen {
  ultimoPartido: PartidoArrow | null;
  proximoPartido: PartidoArrow | null;
}

@Injectable({ providedIn: 'root' })
export class ResultadosService {
  private readonly http = inject(HttpClient);

  getTemporadas(): Observable<TemporadaResumen[]> {
    return this.http.get<TemporadaResumen[]>(`${environment.apiUrl}/api/Resultados/temporadas`);
  }

  getResultados(filtros: FiltrosResultados): Observable<ResultadoPartido[]> {
    return this.http.get<ResultadoPartido[]>(`${environment.apiUrl}/api/Resultados`, {
      params: {
        temporada: filtros.temporada,
        competicion: filtros.competicion,
        grupo: filtros.grupo,
        jornada: filtros.jornada,
      },
    });
  }

  getPartidosArrow(): Observable<PartidosArrowResumen> {
    return this.http.get<PartidosArrowResumen>(
      `${environment.apiUrl}/api/Resultados/arrow/partidos`,
    );
  }
}
