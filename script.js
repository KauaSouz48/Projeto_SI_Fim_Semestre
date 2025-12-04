const BASE = '/api';

// utilitário para mostrar mensagem
function showMsg(text) {
  alert(text);
  console.log('[UI]', text);
}

async function safeJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

// ========================= PRODUTO =========================
async function handleProdutoSubmit(e) {
  e.preventDefault();

  const btn = e.target.querySelector('button[type="submit"]');

  try {
    btn.disabled = true;

    const nome = document.getElementById('produtoNome').value.trim();
    const categoria = document.getElementById('produtoCategoria').value.trim();
    const preco = parseFloat(document.getElementById('produtoPreco').value);
    const estoque = parseInt(document.getElementById('produtoEstoque').value, 10);

    if (!nome) return showMsg('Preencha o nome do produto.');
    if (!categoria) return showMsg('Selecione uma categoria.');
    if (isNaN(preco) || preco < 0) return showMsg('Preço inválido.');
    if (isNaN(estoque) || estoque < 0) return showMsg('Estoque inválido.');

    const payload = { nome, categoria, preco, estoque };

    console.log('[REQUEST] POST /api/products', payload);

    const res = await fetch(`${BASE}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const body = await safeJson(res);
    console.log('[RESPONSE] /api/products', res.status, body);

    if (!res.ok) {
      return showMsg('Erro ao cadastrar produto: ' + (body?.error || body?.message || `Erro ${res.status}`));
    }

    showMsg('Produto cadastrado com sucesso!');
    e.target.reset();
    carregarProdutos();

  } catch (err) {
    console.error('Erro JS ao postar produto:', err);
    showMsg('Erro ao cadastrar produto (ver console)');
  } finally {
    btn.disabled = false;
  }
}

// ========================= FORNECEDOR =========================
async function handleFornecedorSubmit(e) {
  e.preventDefault();

  const btn = e.target.querySelector('button[type="submit"]');

  try {
    btn.disabled = true;

    const nome = document.getElementById('fornecedorNome').value.trim();
    const cnpj = document.getElementById('fornecedorCnpj').value.trim();
    const cidade = document.getElementById('fornecedorCidade').value.trim();

    if (!nome) return showMsg('Preencha o nome do fornecedor.');
    if (!cnpj) return showMsg('Preencha o CNPJ.');
    if (!cidade) return showMsg('Preencha a Cidade.');

    const payload = { nome, cnpj, cidade };

    const res = await fetch(`${BASE}/suppliers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const body = await safeJson(res);

    if (!res.ok) {
      return showMsg('Erro ao cadastrar fornecedor: ' + (body?.error || body?.message || `Erro ${res.status}`));
    }

    showMsg('Fornecedor cadastrado com sucesso!');
    e.target.reset();
    carregarFornecedores();

  } catch (err) {
    console.error('Erro JS ao postar fornecedor:', err);
    showMsg('Erro ao cadastrar fornecedor (ver console)');
  } finally {
    btn.disabled = false;
  }
}

// ========================= CARREGAR LISTAS =========================
async function carregarProdutos() {
  try {
    const res = await fetch(`${BASE}/products`);
    const produtos = await res.json();

    console.log('[LOAD] produtos', produtos);

    const select1 = document.querySelector('#id_produto');
    const select2 = document.querySelector('#produtoSelect');

    [select1, select2].forEach(sel => {
      if (!sel) return;
      sel.innerHTML = '<option value="">Selecione</option>';

      produtos.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id ?? p.codigo;
        opt.textContent = `${p.nome} — R$ ${Number(p.preco).toFixed(2)}`;
        sel.appendChild(opt);
      });
    });

  } catch (err) {
    console.error('Erro carregarProdutos:', err);
  }
}

async function carregarFornecedores() {
  try {
    const res = await fetch(`${BASE}/suppliers`);
    const fornecedores = await res.json();

    console.log('[LOAD] fornecedores', fornecedores);

    const sel = document.querySelector('#id_fornecedor') || document.querySelector('#fornecedorSelect');
    if (!sel) return;

    sel.innerHTML = '<option value="">Selecione</option>';

    fornecedores.forEach(f => {
      const opt = document.createElement('option');
      opt.value = f.id;
      opt.textContent = f.nome;
      sel.appendChild(opt);
    });

  } catch (err) {
    console.error('Erro carregarFornecedores:', err);
  }
}

// ========================= INICIALIZAÇÃO =========================
function init() {
  const formP = document.getElementById('formProduto');
  const formF = document.getElementById('formFornecedor');

  if (formP) formP.addEventListener('submit', handleProdutoSubmit);
  if (formF) formF.addEventListener('submit', handleFornecedorSubmit);

  carregarProdutos();
  carregarFornecedores();
}

document.addEventListener('DOMContentLoaded', init);