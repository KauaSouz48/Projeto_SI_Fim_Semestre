
// Variável para armazenar a lista de produtos (útil para buscar o preço unitário)
let listaProdutos = [];
// Variável para armazenar a lista de fornecedores (para a lógica de pedido, usamos fornecedores como "clientes" de uma compra/pedido)
let listaFornecedores = [];
// Variável para armazenar os itens do pedido (o "carrinho")
let itensDoPedido = [];
const BASE = '/api';

// ======================= 1. CARREGAR PRODUTOS =======================

async function carregarProdutos() {
    try {
        const res = await fetch(`${BASE}/products`);

        if (!res.ok) {
            console.error('Falha ao buscar produtos:', res.status);
            return;
        }

        const produtos = await res.json();
        listaProdutos = produtos; // Salva os dados para uso posterior (ex: buscar preço)

        const selectElement = document.getElementById('produtoSelect');
        if (!selectElement) return;

        selectElement.innerHTML = '<option value="">Selecione o Produto</option>';

        produtos.forEach(p => {
            const opt = document.createElement('option');
            // Usamos o 'codigo' ou 'id' como o valor que será enviado ao backend
            opt.value = p.codigo || p.id;
            // Exibimos o nome e o preço para o usuário
            opt.textContent = `${p.nome} (R$ ${Number(p.preco).toFixed(2)})`;
            selectElement.appendChild(opt);
        });

    } catch (err) {
        console.error('Erro de rede ao carregar produtos:', err);
    }
}

// ======================= 2. CARREGAR FORNECEDORES =======================

// NOTA: Como sua rota de pedido usa 'id_fornecedor', assumimos que o campo
// "Cliente" na verdade se refere ao Fornecedor no contexto de uma compra/pedido.
async function carregarFornecedores() {
    try {
        const res = await fetch(`${BASE}/suppliers`);

        if (!res.ok) {
            console.error('Falha ao buscar fornecedores:', res.status);
            return;
        }

        const fornecedores = await res.json();
        listaFornecedores = fornecedores; // Salva os dados

        const selectElement = document.getElementById('clienteSelect'); // O ID que definimos para o campo
        if (!selectElement) return;

        selectElement.innerHTML = '<option value="">Selecione o Fornecedor</option>';

        fornecedores.forEach(f => {
            const opt = document.createElement('option');
            opt.value = f.id;
            opt.textContent = f.nome;
            selectElement.appendChild(opt);
        });

    } catch (err) {
        console.error('Erro de rede ao carregar fornecedores:', err);
    }
}


// ======================= 3. LÓGICA DE PREÇO AUTOMÁTICO =======================

function atualizarPrecoItem(event) {
    const selectedCodigo = event.target.value; // Pega o código do produto selecionado
    const precoInput = document.getElementById('itemPreco');

    if (!precoInput) return;

    if (!selectedCodigo) {
        precoInput.value = 'R$ 0.00';
        return;
    }

    // Busca o produto na lista que foi carregada (listaProdutos)
    const produtoSelecionado = listaProdutos.find(p => String(p.codigo || p.id) === selectedCodigo);

    if (produtoSelecionado) {
        precoInput.value = `R$ ${Number(produtoSelecionado.preco).toFixed(2)}`;
    } else {
        precoInput.value = 'R$ 0.00';
    }
}


// ================================= 4. LÓGICA DE ADICIONAR ITEM E REMOVER ===========================

function handleAdicionarItem() {
    // 1. Capturar e validar os inputs
    const produtoSelect = document.getElementById('produtoSelect');
    const quantidadeInput = document.getElementById('itemQuantidade');
    const precoInput = document.getElementById('itemPreco');

    const produtoCodigo = produtoSelect.value;
    const quantidade = parseInt(quantidadeInput.value, 10);
    const precoTexto = precoInput.value.replace('R$', '').trim();
    const precoUnitario = parseFloat(precoTexto.replace(',', '.'));

    if (!produtoCodigo || quantidade <= 0 || precoUnitario <= 0) {
        return alert('Por favor, selecione um produto, uma quantidade válida e verifique o preço.');
    }

    // 2. Buscar dados completos do produto
    const produtoSelecionado = listaProdutos.find(p => String(p.codigo || p.id) === produtoCodigo);

    if (!produtoSelecionado) {
        return alert('Erro: Produto não encontrado nos dados carregados.');
    }

    // 3. Criar o objeto item
    const novoItem = {
        produto: produtoSelecionado.nome,
        id_produto: produtoCodigo,
        quantidade: quantidade,
        preco_unitario: precoUnitario,
        total_item: quantidade * precoUnitario
    };

    // 4. Adicionar à lista global e renderizar
    itensDoPedido.push(novoItem);

    // Limpar os campos após adicionar (opcional)
    quantidadeInput.value = '1';

    // Chama as funções de renderização e cálculo
    renderizarItensDoPedido();
    calcularTotalDoPedido();
}

// ... (Dentro de pedidos.js)

function renderizarItensDoPedido() {
    const tbody = document.getElementById('itensPedidoTbody');
    if (!tbody) return;

    // Limpa o corpo da tabela antes de redesenhar
    tbody.innerHTML = '';

    itensDoPedido.forEach((item, index) => {
        const row = tbody.insertRow();

        row.insertCell(0).textContent = item.produto;
        row.insertCell(1).textContent = item.quantidade;
        row.insertCell(2).textContent = `R$ ${item.preco_unitario.toFixed(2)}`;
        row.insertCell(3).textContent = `R$ ${item.total_item.toFixed(2)}`;

        // Botão de Remover
        const cellAcoes = row.insertCell(4);
        const btnRemover = document.createElement('button');
        btnRemover.className = 'btn btn-danger btn-sm';
        btnRemover.textContent = 'Remover';
        // Usa o índice da array para saber qual item remover
        btnRemover.onclick = () => removerItemDoPedido(index);
        cellAcoes.appendChild(btnRemover);
    });
}

function calcularTotalDoPedido() {
    const totalInput = document.getElementById('pedidoTotal');
    if (!totalInput) return;

    const total = itensDoPedido.reduce((sum, item) => sum + item.total_item, 0);
    totalInput.value = `R$ ${total.toFixed(2)}`;
}

function removerItemDoPedido(index) {
    // Remove 1 elemento a partir do índice
    itensDoPedido.splice(index, 1);

    // Redesenha e recalcula
    renderizarItensDoPedido();
    calcularTotalDoPedido();
}


// ======================= 5. LÓGICA DE FINALIZAR PEDIDO =======================

/**
 * Monta o payload do pedido e envia via POST para a API /orders.
 */
async function handleFinalizarPedido(e) {
    // 1. Impedir o recarregamento da página (comportamento padrão de um formulário)
    e.preventDefault(); 

    const clienteSelect = document.getElementById('clienteSelect');
    const id_fornecedor = clienteSelect.value;

    // A. Validação Principal
    if (!id_fornecedor) {
        return alert('Por favor, selecione um Fornecedor antes de finalizar o pedido.');
    }

    if (itensDoPedido.length === 0) {
        return alert('Adicione pelo menos um item ao pedido.');
    }

    // 2. Construção do Payload (Formato que o Backend espera)
    const itensParaBackend = itensDoPedido.map(item => ({
        // Usamos o ID do produto e não o nome
        id_produto: item.id_produto, 
        quantidade: item.quantidade,
        // O preço unitário já está limpo e é um número
        preco_unitario: item.preco_unitario 
    }));
    
    // Tentativa de pegar a data do pedido, ou usa a data atual como fallback
    const dataInput = document.querySelector('input[name="pedidoData"]'); 
    const data_pedido = dataInput && dataInput.value ? dataInput.value : new Date().toISOString().split('T')[0];

    const pedidoPayload = {
        id_fornecedor: id_fornecedor,
        data_pedido: data_pedido,
        itens: itensParaBackend
    };

    // 3. Envio para a API
    try {
        const res = await fetch(`${BASE}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(pedidoPayload),
        });

        if (!res.ok) {
            // Tenta obter dados de erro mais detalhados do servidor
            const errorData = await res.json(); 
            console.error('Falha ao registrar pedido:', errorData);
            return alert(`Erro ao finalizar pedido: ${errorData.message || res.statusText}`);
        }

        // 4. Sucesso e Reset
        const pedidoCriado = await res.json();
        alert(`🎉 Pedido #${pedidoCriado.id || 'N/A'} finalizado com sucesso!`);
        
        // Chama a função para limpar todo o estado e a interface
        resetFormularioPedido(); 

    } catch (err) {
        console.error('Erro de rede ao finalizar pedido:', err);
        alert('Erro de rede. Verifique sua conexão ou o endpoint da API.');
    }
}

/**
 * Reseta o estado (carrinho) e a interface do formulário.
 */
function resetFormularioPedido() {
    // Limpa a lista de itens in-memory (o "carrinho")
    itensDoPedido = []; 
    // Limpa a tabela de itens na interface
    renderizarItensDoPedido(); 
    // Zera o total exibido
    calcularTotalDoPedido(); 
    // Reseta todos os campos do formulário principal
    const formPrincipal = document.getElementById('formPedidoPrincipal');
    if (formPrincipal) formPrincipal.reset();
    
    // Garante que o campo de preço (que não é resetado automaticamente) volte a R$ 0.00
    const precoInput = document.getElementById('itemPreco');
    if (precoInput) precoInput.value = 'R$ 0.00'; 
}


// ======================= 6. INICIALIZAÇÃO =======================

    document.addEventListener('DOMContentLoaded', () => {
    // Inicializa a carga de dados
    carregarProdutos();
    carregarFornecedores();

    // 1. Listener para atualizar o preço do item
    const produtoSelect = document.getElementById('produtoSelect');
    if (produtoSelect) {
        produtoSelect.addEventListener('change', atualizarPrecoItem);
    }

    // 2. Listener para o botão ADICIONAR ITEM (chama handleAdicionarItem)
    const btnAdicionarItem = document.getElementById('btnAdicionarItem');
    // Para evitar que o botão com o type="submit" dentro de um form recarregue a página, 
    // é comum usar type="button" ou ter o listener fora do form.
    if (btnAdicionarItem) {
        btnAdicionarItem.addEventListener('click', (e) => {
            // Previne o comportamento de submit caso ele esteja num formulário menor
            e.preventDefault(); 
            handleAdicionarItem();
        });
    }

    // 3. Listener para o formulário principal FINALIZAR PEDIDO (chama handleFinalizarPedido)
    const formPrincipal = document.getElementById('formPedidoPrincipal');
    if (formPrincipal) {
        // Usa o evento 'submit' para garantir que ele funcione ao clicar no botão
        // ou ao pressionar ENTER no último campo do formulário.
        formPrincipal.addEventListener('submit', handleFinalizarPedido);
    }
    
    // Inicializa o total e a tabela de itens (vazios no início)
    calcularTotalDoPedido();
    renderizarItensDoPedido();
});