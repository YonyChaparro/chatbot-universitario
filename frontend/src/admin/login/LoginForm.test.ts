import { describe, expect, it } from 'vitest';
import { renderLoginForm } from './LoginForm';
import { ClienteAdministrativo } from '../../shared/clienteAdministrativo';
import { MENSAJE_ERROR_LOGIN_GENERICO } from './logicaLogin';
import type { SesionAdministrativa } from '../../shared/models';

/**
 * Pruebas unitarias del LoginForm (Tarea 6.6):
 * - mensaje de error genérico único ante cualquier fallo (Requirement 6.3, 6.4)
 * - control de envío deshabilitado + indicador de carga durante la solicitud (Requirement 6.7)
 * - al éxito, llama a onExito con la sesión recibida (Requirement 6.2)
 */
describe('LoginForm', () => {
  it('muestra el mismo mensaje genérico ante un fallo de no-autorizado', async () => {
    const cliente = new ClienteAdministrativo();
    cliente.configurarModoMock('iniciarSesion', 'no-autorizado');

    const contenedor = document.createElement('div');
    renderLoginForm(contenedor, { clienteAdministrativo: cliente, onExito: () => {} });

    const formulario = contenedor.querySelector<HTMLFormElement>('.login-admin__formulario')!;
    formulario.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    const bannerError = contenedor.querySelector<HTMLElement>('[data-testid="login-error"]')!;
    expect(bannerError.hidden).toBe(false);
    expect(bannerError.textContent).toBe(MENSAJE_ERROR_LOGIN_GENERICO);
  });

  it('muestra el mismo mensaje genérico ante un fallo de error-red', async () => {
    const cliente = new ClienteAdministrativo();
    cliente.configurarModoMock('iniciarSesion', 'error-red');

    const contenedor = document.createElement('div');
    renderLoginForm(contenedor, { clienteAdministrativo: cliente, onExito: () => {} });

    const formulario = contenedor.querySelector<HTMLFormElement>('.login-admin__formulario')!;
    formulario.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    const bannerError = contenedor.querySelector<HTMLElement>('[data-testid="login-error"]')!;
    expect(bannerError.textContent).toBe(MENSAJE_ERROR_LOGIN_GENERICO);
  });

  it('deshabilita el control de envío y muestra indicador de carga mientras la solicitud está en curso', async () => {
    const cliente = new ClienteAdministrativo();
    const contenedor = document.createElement('div');
    renderLoginForm(contenedor, { clienteAdministrativo: cliente, onExito: () => {} });

    const formulario = contenedor.querySelector<HTMLFormElement>('.login-admin__formulario')!;
    const boton = contenedor.querySelector<HTMLButtonElement>('[data-testid="login-enviar"]')!;

    formulario.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(boton.disabled).toBe(true);
    expect(boton.getAttribute('aria-busy')).toBe('true');

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(boton.disabled).toBe(false);
  });

  it('al éxito, invoca onExito con la sesión recibida', async () => {
    const cliente = new ClienteAdministrativo();
    let sesionRecibida: SesionAdministrativa | undefined;

    const contenedor = document.createElement('div');
    renderLoginForm(contenedor, {
      clienteAdministrativo: cliente,
      onExito: (sesion) => {
        sesionRecibida = sesion;
      },
    });

    const formulario = contenedor.querySelector<HTMLFormElement>('.login-admin__formulario')!;
    formulario.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(sesionRecibida).toBeDefined();
    expect(sesionRecibida!.usuario).toBeDefined();
  });
});
