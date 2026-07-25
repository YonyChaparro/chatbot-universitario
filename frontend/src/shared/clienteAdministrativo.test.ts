import { describe, expect, it } from 'vitest';
import { ClienteAdministrativo } from './clienteAdministrativo';

/**
 * Pruebas unitarias de los modos de mock de ClienteAdministrativo (Tarea 2.10).
 * Validates: Requirements 18.1, 18.2, 18.3, 18.4
 */
describe('ClienteAdministrativo — modos de mock configurables', () => {
  it('iniciarSesion en modo éxito retorna una SesionAdministrativa con expiración a 3 horas', async () => {
    const cliente = new ClienteAdministrativo();
    const resultado = await cliente.iniciarSesion('yony-dev', 'clave-cualquiera');

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.datos.usuario).toBe('yony-dev');
      expect(resultado.datos.expiraEn - resultado.datos.inicioSesion).toBe(3 * 60 * 60 * 1000);
    }
  });

  it('iniciarSesion en modo no-autorizado retorna un error clasificado como no-autorizado', async () => {
    const cliente = new ClienteAdministrativo();
    cliente.configurarModoMock('iniciarSesion', 'no-autorizado');

    const resultado = await cliente.iniciarSesion('yony-dev', 'clave-incorrecta');
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.error.categoria).toBe('no-autorizado');
    }
  });

  it('listarApiKeysGemini soporta los cinco modos de mock', async () => {
    const cliente = new ClienteAdministrativo();

    cliente.configurarModoMock('listarApiKeysGemini', 'exito');
    expect((await cliente.listarApiKeysGemini()).ok).toBe(true);

    cliente.configurarModoMock('listarApiKeysGemini', 'error-red');
    const resultadoRed = await cliente.listarApiKeysGemini();
    expect(resultadoRed.ok).toBe(false);
    if (!resultadoRed.ok) expect(resultadoRed.error.categoria).toBe('red-o-timeout');

    cliente.configurarModoMock('listarApiKeysGemini', 'timeout');
    const resultadoTimeout = await cliente.listarApiKeysGemini();
    expect(resultadoTimeout.ok).toBe(false);
    if (!resultadoTimeout.ok) expect(resultadoTimeout.error.categoria).toBe('red-o-timeout');

    cliente.configurarModoMock('listarApiKeysGemini', 'error-codigo-backend');
    const resultadoBackend = await cliente.listarApiKeysGemini();
    expect(resultadoBackend.ok).toBe(false);
    if (!resultadoBackend.ok) expect(resultadoBackend.error.categoria).toBe('codigo-backend');

    cliente.configurarModoMock('listarApiKeysGemini', 'no-autorizado');
    const resultadoNoAuth = await cliente.listarApiKeysGemini();
    expect(resultadoNoAuth.ok).toBe(false);
    if (!resultadoNoAuth.ok) expect(resultadoNoAuth.error.categoria).toBe('no-autorizado');
  });

  it('agregarApiKeyGemini en éxito retorna la key con el nombre dado, o el nombre por defecto si no se especifica', async () => {
    const cliente = new ClienteAdministrativo();

    const conNombre = await cliente.agregarApiKeyGemini('valor-secreto', 'mi-key');
    expect(conNombre.ok).toBe(true);
    if (conNombre.ok) expect(conNombre.datos.nombre).toBe('mi-key');

    const sinNombre = await cliente.agregarApiKeyGemini('valor-secreto');
    expect(sinNombre.ok).toBe(true);
    if (sinNombre.ok) expect(sinNombre.datos.nombre.length).toBeGreaterThan(0);
  });

  it('revelarApiKeyGemini en éxito retorna un valor completo no vacío; en error, retorna error clasificado', async () => {
    const cliente = new ClienteAdministrativo();

    const exito = await cliente.revelarApiKeyGemini('id-cualquiera');
    expect(exito.ok).toBe(true);
    if (exito.ok) expect(exito.datos.length).toBeGreaterThan(0);

    cliente.configurarModoMock('revelarApiKeyGemini', 'error-codigo-backend');
    const error = await cliente.revelarApiKeyGemini('id-cualquiera');
    expect(error.ok).toBe(false);
  });

  it('eliminarApiKeyGemini en éxito y en error de red', async () => {
    const cliente = new ClienteAdministrativo();

    const exito = await cliente.eliminarApiKeyGemini('id-cualquiera');
    expect(exito.ok).toBe(true);

    cliente.configurarModoMock('eliminarApiKeyGemini', 'error-red');
    const error = await cliente.eliminarApiKeyGemini('id-cualquiera');
    expect(error.ok).toBe(false);
  });

  it('consultarPinecone es de solo lectura: la clase no expone ningún método de mutación de Pinecone', async () => {
    const cliente = new ClienteAdministrativo();
    const resultado = await cliente.consultarPinecone();
    expect(resultado.ok).toBe(true);

    const metodos = Object.getOwnPropertyNames(ClienteAdministrativo.prototype);
    const metodosMutacionPinecone = metodos.filter(
      (m) => /pinecone/i.test(m) && !/consultar/i.test(m),
    );
    expect(metodosMutacionPinecone).toEqual([]);
  });

  it('consultarSyncState es de solo lectura: la clase no expone ningún método de mutación de Sync_State', async () => {
    const cliente = new ClienteAdministrativo();
    const resultado = await cliente.consultarSyncState();
    expect(resultado.ok).toBe(true);

    const metodos = Object.getOwnPropertyNames(ClienteAdministrativo.prototype);
    const metodosMutacionSync = metodos.filter(
      (m) => /syncstate|sync_state/i.test(m) && !/consultar/i.test(m),
    );
    expect(metodosMutacionSync).toEqual([]);
  });

  it('cada operación soporta configurarModoMock de forma independiente de las demás', async () => {
    const cliente = new ClienteAdministrativo();
    cliente.configurarModoMock('consultarPinecone', 'error-red');

    const pinecone = await cliente.consultarPinecone();
    const syncState = await cliente.consultarSyncState();

    expect(pinecone.ok).toBe(false);
    expect(syncState.ok).toBe(true);
  });
});
