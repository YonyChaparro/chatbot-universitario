import { describe, expect, it } from 'vitest';
import { renderChatPublico } from './ChatPublico';
import { ClienteRAG } from '../../shared/clienteRag';

/**
 * Pruebas unitarias del estado inicial del Chat_Publico (Tarea 4.2).
 * Validates: Requirements 2.1, 2.2
 */
describe('Chat_Publico — estado inicial', () => {
  it('muestra el mensaje introductorio del asistente sin requerir ninguna acción previa', () => {
    const contenedor = document.createElement('div');
    renderChatPublico(contenedor);

    const areaMensajes = contenedor.querySelector('[data-testid="chat-mensajes"]');
    expect(areaMensajes).not.toBeNull();
    expect(areaMensajes!.textContent).toContain('asistente');
    expect(areaMensajes!.children.length).toBe(1);
    const mensaje = areaMensajes!.querySelector('[data-autor="asistente"]');
    expect(mensaje).not.toBeNull();
    expect(mensaje!.getAttribute('data-estado')).toBe('respondido');
  });

  it('el input de pregunta está habilitado', () => {
    const contenedor = document.createElement('div');
    renderChatPublico(contenedor);

    const input = contenedor.querySelector<HTMLTextAreaElement>('[data-testid="chat-input"]');
    expect(input).not.toBeNull();
    expect(input!.disabled).toBe(false);
  });

  it('el control de envío está deshabilitado inicialmente (input vacío)', () => {
    const contenedor = document.createElement('div');
    renderChatPublico(contenedor);

    const boton = contenedor.querySelector<HTMLButtonElement>('[data-testid="chat-enviar"]');
    expect(boton).not.toBeNull();
    expect(boton!.disabled).toBe(true);
  });
});

/**
 * Pruebas unitarias de validación de preguntas vacías/solo espacios (Tarea 4.3).
 * Validates: Requirements 2.3, 3.5
 */
describe('Chat_Publico — validación de preguntas vacías o solo espacios', () => {
  it('el control de envío permanece deshabilitado si el input contiene solo espacios/tabulaciones', () => {
    const contenedor = document.createElement('div');
    renderChatPublico(contenedor);

    const input = contenedor.querySelector<HTMLTextAreaElement>('[data-testid="chat-input"]')!;
    const boton = contenedor.querySelector<HTMLButtonElement>('[data-testid="chat-enviar"]')!;

    input.value = '   \t\t  ';
    input.dispatchEvent(new Event('input'));

    expect(boton.disabled).toBe(true);
  });

  it('someter el formulario con texto solo de espacios no agrega mensajes ni llama a ClienteRAG', async () => {
    const contenedor = document.createElement('div');
    let llamadas = 0;
    const clienteRag = new ClienteRAG('exito-sin-fuentes');
    const preguntarOriginal = clienteRag.preguntar.bind(clienteRag);
    clienteRag.preguntar = async (texto: string) => {
      llamadas += 1;
      return preguntarOriginal(texto);
    };

    renderChatPublico(contenedor, clienteRag);

    const input = contenedor.querySelector<HTMLTextAreaElement>('[data-testid="chat-input"]')!;
    const formulario = contenedor.querySelector<HTMLFormElement>('.chat-publico__formulario')!;
    const areaMensajes = contenedor.querySelector('[data-testid="chat-mensajes"]')!;
    const cantidadInicial = areaMensajes.children.length;

    input.value = '   ';
    input.dispatchEvent(new Event('input'));
    formulario.dispatchEvent(new Event('submit', { cancelable: true }));

    expect(llamadas).toBe(0);
    expect(areaMensajes.children.length).toBe(cantidadInicial);
  });
});

/**
 * Pruebas unitarias de renderizado de fuentes y auto-scroll (Tarea 4.8).
 * Validates: Requirements 4.2, 4.3, 4.4
 */
describe('Chat_Publico — renderizado de fuentes y auto-scroll', () => {
  it('muestra las fuentes cuando la respuesta las incluye', async () => {
    const contenedor = document.createElement('div');
    const clienteRag = new ClienteRAG('exito-con-fuentes');
    renderChatPublico(contenedor, clienteRag);

    const input = contenedor.querySelector<HTMLTextAreaElement>('[data-testid="chat-input"]')!;
    const formulario = contenedor.querySelector<HTMLFormElement>('.chat-publico__formulario')!;

    input.value = '¿Cuál es el horario de la biblioteca?';
    input.dispatchEvent(new Event('input'));
    formulario.dispatchEvent(new Event('submit', { cancelable: true }));

    await new Promise((resolve) => setTimeout(resolve, 0));

    const fuentes = contenedor.querySelector('[data-testid="chat-fuentes"]');
    expect(fuentes).not.toBeNull();
    expect(fuentes!.children.length).toBeGreaterThan(0);
  });

  it('no muestra ninguna lista de fuentes cuando la respuesta no las incluye', async () => {
    const contenedor = document.createElement('div');
    const clienteRag = new ClienteRAG('exito-sin-fuentes');
    renderChatPublico(contenedor, clienteRag);

    const input = contenedor.querySelector<HTMLTextAreaElement>('[data-testid="chat-input"]')!;
    const formulario = contenedor.querySelector<HTMLFormElement>('.chat-publico__formulario')!;

    input.value = '¿Cómo me matriculo?';
    input.dispatchEvent(new Event('input'));
    formulario.dispatchEvent(new Event('submit', { cancelable: true }));

    await new Promise((resolve) => setTimeout(resolve, 0));

    const fuentes = contenedor.querySelector('[data-testid="chat-fuentes"]');
    expect(fuentes).toBeNull();
  });

  it('dispara auto-scroll (scrollTop = scrollHeight) al recibir una nueva respuesta', async () => {
    const contenedor = document.createElement('div');
    const clienteRag = new ClienteRAG('exito-sin-fuentes');
    renderChatPublico(contenedor, clienteRag);

    const areaMensajes = contenedor.querySelector<HTMLElement>('[data-testid="chat-mensajes"]')!;
    Object.defineProperty(areaMensajes, 'scrollHeight', { value: 999, configurable: true });
    areaMensajes.scrollTop = 0;

    const input = contenedor.querySelector<HTMLTextAreaElement>('[data-testid="chat-input"]')!;
    const formulario = contenedor.querySelector<HTMLFormElement>('.chat-publico__formulario')!;

    input.value = '¿Cómo me matriculo?';
    input.dispatchEvent(new Event('input'));
    formulario.dispatchEvent(new Event('submit', { cancelable: true }));

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(areaMensajes.scrollTop).toBe(999);
  });
});

/**
 * Pruebas unitarias de manejo de errores y reintento (Tarea 4.9).
 * Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5
 */
describe('Chat_Publico — manejo de errores y reintento', () => {
  it('muestra un mensaje de error curado con control de reintento y de descarte', async () => {
    const contenedor = document.createElement('div');
    const clienteRag = new ClienteRAG('error-red');
    renderChatPublico(contenedor, clienteRag);

    const input = contenedor.querySelector<HTMLTextAreaElement>('[data-testid="chat-input"]')!;
    const formulario = contenedor.querySelector<HTMLFormElement>('.chat-publico__formulario')!;

    input.value = 'pregunta cualquiera';
    input.dispatchEvent(new Event('input'));
    formulario.dispatchEvent(new Event('submit', { cancelable: true }));

    await new Promise((resolve) => setTimeout(resolve, 0));

    const mensajeError = contenedor.querySelector('[data-testid="chat-mensaje-error"]');
    expect(mensajeError).not.toBeNull();
    expect(mensajeError!.textContent).not.toContain('Fallo de red (simulado)');
    expect(contenedor.querySelector('[data-testid="chat-reintentar"]')).not.toBeNull();
    expect(contenedor.querySelector('[data-testid="chat-descartar"]')).not.toBeNull();
  });

  it('descartar el error re-habilita el control de envío', async () => {
    const contenedor = document.createElement('div');
    const clienteRag = new ClienteRAG('error-red');
    renderChatPublico(contenedor, clienteRag);

    const input = contenedor.querySelector<HTMLTextAreaElement>('[data-testid="chat-input"]')!;
    const formulario = contenedor.querySelector<HTMLFormElement>('.chat-publico__formulario')!;
    const boton = contenedor.querySelector<HTMLButtonElement>('[data-testid="chat-enviar"]')!;

    input.value = 'pregunta cualquiera';
    input.dispatchEvent(new Event('input'));
    formulario.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    // Mientras el error está mostrado y no descartado, el envío permanece
    // deshabilitado (Requirement 5.5: no se habilita inmediatamente).
    input.value = 'otra pregunta';
    input.dispatchEvent(new Event('input'));
    expect(boton.disabled).toBe(true);

    const botonDescartar = contenedor.querySelector<HTMLButtonElement>(
      '[data-testid="chat-descartar"]',
    )!;
    botonDescartar.click();

    expect(boton.disabled).toBe(false);
  });

  it('reintentar reenvía la pregunta y, en éxito, muestra la respuesta', async () => {
    const contenedor = document.createElement('div');
    const clienteRag = new ClienteRAG('error-red');
    renderChatPublico(contenedor, clienteRag);

    const input = contenedor.querySelector<HTMLTextAreaElement>('[data-testid="chat-input"]')!;
    const formulario = contenedor.querySelector<HTMLFormElement>('.chat-publico__formulario')!;

    input.value = 'pregunta original';
    input.dispatchEvent(new Event('input'));
    formulario.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    clienteRag.configurarModoMock('exito-sin-fuentes');
    const botonReintentar = contenedor.querySelector<HTMLButtonElement>(
      '[data-testid="chat-reintentar"]',
    )!;
    const idAsistente = botonReintentar.closest('[data-message-id]')!.getAttribute(
      'data-message-id',
    )!;
    botonReintentar.click();
    await new Promise((resolve) => setTimeout(resolve, 0));

    const mensajeRespondido = contenedor.querySelector(
      `[data-message-id="${idAsistente}"][data-estado="respondido"]`,
    );
    expect(mensajeRespondido).not.toBeNull();
    expect(mensajeRespondido!.textContent).toContain('pregunta original');
  });
});
