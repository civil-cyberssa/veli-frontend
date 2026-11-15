import { test, expect, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('hasLoggedBefore', 'true'));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.hostname === '127.0.0.1' ? route.continue() : route.abort();
  });
});

async function login(page: Page) {
  // Exercise the real NextAuth handler against the local synthetic API.
  const csrf = await (await page.request.get('/api/auth/csrf')).json();
  const response = await page.request.post('/api/auth/callback/credentials', {
    form: { csrfToken: csrf.csrfToken, email: 'learner@example.test', password: 'test-only-password', json: 'true', callbackUrl: 'http://127.0.0.1:3200/financeiro' },
  });
  expect(response.ok()).toBeTruthy();
  const session = await (await page.request.get('/api/auth/session')).json();
  expect(session.student_full_name).toBe('Aluno de teste');
}

for (const path of ['/home', '/financeiro', '/profile/edit']) {
  test(`P0 visitante não acessa ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/auth/);
    await expect(page.getByRole('button', { name: 'Entrar na conta' })).toBeVisible();
  });
}

test('P0 login inválido informa erro sem abrir área privada', async ({ page }) => {
  await page.goto('/auth');
  await page.getByLabel('E-mail', { exact: true }).fill('learner@example.test');
  await page.getByLabel('Senha', { exact: true }).fill('invalid-test-password');
  await page.getByRole('button', { name: 'Entrar na conta' }).click();
  await expect(page.getByText('Falha na autenticação')).toBeVisible();
  await expect(page).toHaveURL(/\/auth/);
});

test('P0 login válido no formulário cria sessão e sai do login', async ({ page }) => {
  await page.goto('/auth');
  await page.getByLabel('E-mail', { exact: true }).fill('learner@example.test');
  await page.getByLabel('Senha', { exact: true }).fill('test-only-password');
  await page.getByRole('button', { name: 'Entrar na conta' }).click();
  await expect(page).toHaveURL(/\/(home|course-selection)/);
  const session = await (await page.request.get('/api/auth/session')).json();
  expect(session.student_full_name).toBe('Aluno de teste');
});

test('P1 financeiro vazio não inventa dívida e não quebra a tela', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await login(page);
  await page.goto('/financeiro');
  await expect(page.getByText('Nenhum plano contratado encontrado')).toBeVisible();
  await expect(page.getByText('Nenhum pagamento pendente')).toBeVisible();
  expect(errors).toEqual([]);
});

test('P1 indisponibilidade financeira aparece como erro, não como saldo vazio', async ({ page }) => {
  await login(page);
  await page.route('**/student-portal/current-contracted-offer/', route => route.fulfill({ status: 503, json: { detail: 'Financeiro indisponível no teste' }, headers: { 'Access-Control-Allow-Origin': 'http://127.0.0.1:3200', 'Access-Control-Allow-Credentials': 'true' } }));
  await page.goto('/financeiro');
  await expect(page.getByText(/Erro ao carregar dados financeiros:/)).toBeVisible();
  await expect(page.getByText('Nenhum plano contratado encontrado')).toHaveCount(0);
});

test('P0 logout encerra sessão e volta a bloquear o financeiro', async ({ page }) => {
  await login(page);
  const csrf = await (await page.request.get('/api/auth/csrf')).json();
  await page.request.post('/api/auth/signout', { form: { csrfToken: csrf.csrfToken, json: 'true' } });
  await page.goto('/financeiro');
  await expect(page).toHaveURL(/\/auth/);
});
