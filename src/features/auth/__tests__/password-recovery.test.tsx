import { StrictMode } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PasswordRecovery } from '../password-recovery';

const fetchMock = vi.fn();
const ok = () => Promise.resolve({ ok: true, status: 200, json: async () => ({ detail: 'OK' }) });

beforeEach(() => {
  fetchMock.mockReset().mockImplementation(ok);
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState({}, '', '/redefinir-senha#uid=MQ&token=demo-token');
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('Password recovery', () => {
  it('requests a link for the originating project without returning credentials', async () => {
    render(<PasswordRecovery mode="request" />);
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'ana@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar link por e-mail' }));
    await screen.findByText('Confira seu e-mail.');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ email: 'ana@example.com', project: 'student' });
  });

  it('recognizes URL data automatically and removes it, including in StrictMode', async () => {
    render(<StrictMode><PasswordRecovery mode="confirm" /></StrictMode>);
    await screen.findByLabelText('Nova senha');
    expect(window.location.hash).toBe('');
    expect(screen.queryByDisplayValue('demo-token')).not.toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ uid: 'MQ', token: 'demo-token', project: 'student' });
  });

  it('shows strength and rejects mismatched passwords without sending', async () => {
    render(<PasswordRecovery mode="confirm" />);
    fireEvent.change(await screen.findByLabelText('Nova senha'), { target: { value: 'Strong-Example123!' } });
    fireEvent.change(screen.getByLabelText('Confirme a nova senha'), { target: { value: 'Different-Example123!' } });
    expect(screen.getByText('Forte')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toHaveTextContent('As senhas não coincidem.');
  });

  it('submits credentials from memory and offers login after success', async () => {
    render(<PasswordRecovery mode="confirm" />);
    fireEvent.change(await screen.findByLabelText('Nova senha'), { target: { value: 'Strong-Example123!' } });
    fireEvent.change(screen.getByLabelText('Confirme a nova senha'), { target: { value: 'Strong-Example123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
    await screen.findByText('Tudo pronto para voltar.');
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toMatchObject({ uid: 'MQ', token: 'demo-token', new_password: 'Strong-Example123!', confirm_password: 'Strong-Example123!' });
    expect(screen.getByRole('link', { name: 'Voltar para entrar' })).toHaveAttribute('href', '/auth');
  });

  it('offers a new link for invalid or expired tokens', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400, json: async () => ({ detail: 'Link expirado.' }) });
    render(<PasswordRecovery mode="confirm" />);
    await screen.findByRole('link', { name: 'Solicitar um novo link' });
    expect(screen.queryByLabelText('Nova senha')).not.toBeInTheDocument();
  });

  it('allows retry after a network failure', async () => {
    fetchMock.mockRejectedValueOnce(new Error('Falha de conexão.'));
    render(<PasswordRecovery mode="request" />);
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'ana@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar link por e-mail' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Falha de conexão.'));
    expect(screen.getByRole('button', { name: 'Enviar link por e-mail' })).toBeEnabled();
  });
});
