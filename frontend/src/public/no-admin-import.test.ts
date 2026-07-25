import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Verificación estática (Requirement 1.4, design.md "Architecture"):
 * ningún archivo bajo src/public/** debe importar nada de src/admin/**
 * (ni por ruta relativa, ni vía el alias '@admin').
 */

function listarArchivosTs(directorio: string): string[] {
  const entradas = readdirSync(directorio);
  const archivos: string[] = [];

  for (const entrada of entradas) {
    const rutaCompleta = join(directorio, entrada);
    const info = statSync(rutaCompleta);

    if (info.isDirectory()) {
      archivos.push(...listarArchivosTs(rutaCompleta));
    } else if (entrada.endsWith('.ts') && !entrada.endsWith('.test.ts')) {
      archivos.push(rutaCompleta);
    }
  }

  return archivos;
}

describe('Separación App Pública / App Administrativa (Requirement 1.4)', () => {
  it('ningún archivo de src/public/** importa de src/admin/** ni de @admin', () => {
    const directorioPublico = join(__dirname);
    const archivos = listarArchivosTs(directorioPublico);

    expect(archivos.length).toBeGreaterThan(0);

    const patronImportAdmin = /from\s+['"](@admin|.*\/admin\/|\.\.\/admin\/)/;
    const violaciones: string[] = [];

    for (const archivo of archivos) {
      const contenido = readFileSync(archivo, 'utf-8');
      if (patronImportAdmin.test(contenido)) {
        violaciones.push(archivo);
      }
    }

    expect(violaciones).toEqual([]);
  });
});
