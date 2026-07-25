import { describe, expect, it } from 'vitest';
import { ClienteRAG } from './clienteRag';

/**
 * Pruebas unitarias de los modos de mock de ClienteRAG (Tarea 2.10).
 * Validates: Requirements 18.1, 18.2, 18.3, 18.4
 */
describe('ClienteRAG — modos de mock configurables', () => {
  it('modo éxito-con-fuentes retorna texto y una lista de fuentes no vacía', async () => {
    const cliente = new ClienteRAG('exito-con-fuentes');
    const respuesta = await cliente.preguntar('¿Cuál es el horario de la biblioteca?');

    expect(respuesta.ok).toBe(true);
    if (respuesta.ok) {
      expect(respuesta.texto.length).toBeGreaterThan(0);
      expect(respuesta.fuentes).toBeDefined();
      expect(respuesta.fuentes!.length).toBeGreaterThan(0);
    }
  });

  it('modo éxito-sin-fuentes retorna texto sin ninguna fuente', async () => {
    const cliente = new ClienteRAG('exito-sin-fuentes');
    const respuesta = await cliente.preguntar('¿Cómo me matriculo?');

    expect(respuesta.ok).toBe(true);
    if (respuesta.ok) {
      expect(respuesta.texto.length).toBeGreaterThan(0);
      expect(respuesta.fuentes).toBeUndefined();
    }
  });

  it('modo error-red retorna un error clasificado como red-o-timeout', async () => {
    const cliente = new ClienteRAG('error-red');
    const respuesta = await cliente.preguntar('pregunta cualquiera');

    expect(respuesta.ok).toBe(false);
    if (!respuesta.ok) {
      expect(respuesta.error.categoria).toBe('red-o-timeout');
    }
  });

  it('modo timeout retorna un error clasificado como red-o-timeout', async () => {
    const cliente = new ClienteRAG('timeout');
    const respuesta = await cliente.preguntar('pregunta cualquiera');

    expect(respuesta.ok).toBe(false);
    if (!respuesta.ok) {
      expect(respuesta.error.categoria).toBe('red-o-timeout');
    }
  });

  it('modo error-codigo-backend retorna un error clasificado como codigo-backend', async () => {
    const cliente = new ClienteRAG('error-codigo-backend');
    const respuesta = await cliente.preguntar('pregunta cualquiera');

    expect(respuesta.ok).toBe(false);
    if (!respuesta.ok) {
      expect(respuesta.error.categoria).toBe('codigo-backend');
    }
  });

  it('configurarModoMock cambia el comportamiento de las siguientes llamadas', async () => {
    const cliente = new ClienteRAG('exito-sin-fuentes');
    cliente.configurarModoMock('error-red');

    const respuesta = await cliente.preguntar('pregunta cualquiera');
    expect(respuesta.ok).toBe(false);
  });
});
