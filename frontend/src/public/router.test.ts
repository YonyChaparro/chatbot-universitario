import { describe, expect, it } from 'vitest';
import { montarAppPublica } from './router';

describe('App Pública — enrutamiento base (Requirement 1.2)', () => {
  it('monta el Chat_Publico en la raíz sin exigir ninguna autenticación', () => {
    const contenedor = document.createElement('div');

    montarAppPublica(contenedor);

    const seccionChat = contenedor.querySelector('.chat-publico');
    expect(seccionChat).not.toBeNull();
    // No debe existir ningún indicio de pantalla de login o de guardia de
    // sesión en la App Pública.
    expect(contenedor.querySelector('[data-testid="login-form"]')).toBeNull();
  });

  it('no requiere ningún estado de sesión previo para renderizar', () => {
    const contenedor = document.createElement('div');

    expect(() => montarAppPublica(contenedor)).not.toThrow();
    expect(contenedor.children.length).toBeGreaterThan(0);
  });
});
