// Contas fictícias para testar a tela
const contas = [
    {nome: "Google", email: "usuario@gmail.com", senha: "minhasenha123"},
    {nome: "Instagram", email: "usuario@email.com", senha: "senhaInstagram456"},
    {nome: "GitHub", email: "usuario@email.com", senha: "github789"} ];

const listaContas = document.getElementById("contas");
let contaEditando = null;

const btnContas = document.getElementById("btnPerfil");

btnContas.addEventListener("click", () => {
    window.location.href = "telaPerfil.html";
});

function mostrarContas(lista = contas) {
    listaContas.innerHTML = "";

    if (lista.length === 0) {
        listaContas.textContent = "Nenhuma conta encontrada.";
        return;
    }

    lista.forEach((conta) => {
        const cartao = document.createElement("div");
        cartao.classList.add("cartaoConta");

        const nome = document.createElement("h3");
        nome.textContent = conta.nome;

        const email = document.createElement("p");
        email.textContent = conta.email;

        const senha = document.createElement("p");
        senha.textContent = "Senha: ••••••••";

        const btnVisualizar = document.createElement("button");
        btnVisualizar.textContent = "Mostrar senha";

        btnVisualizar.addEventListener("click", () => {
            if (senha.textContent === "Senha: ••••••••") {
                senha.textContent = "Senha: " + conta.senha;
                btnVisualizar.textContent = "Ocultar senha";
            } else {
                senha.textContent = "Senha: ••••••••";
                btnVisualizar.textContent = "Mostrar senha";
            }
        });

        const btnCopiar = document.createElement("button");
        btnCopiar.textContent = "Copiar senha";

        btnCopiar.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(conta.senha);
                btnCopiar.textContent = "Copiado!";
            } catch (erro) {
                btnCopiar.textContent = "Erro ao copiar";
                console.error("Não foi possível copiar a senha:", erro);
            }
        });

        const btnEditar = document.createElement("button")
        btnEditar.textContent = "Editar";

        btnEditar.addEventListener("click", () => {
            contaEditando = conta;

            nomeConta.value = conta.nome;
            emailConta.value = conta.email;
            senhaConta.value = conta.senha;

            formularioConta.style.display = "block";
        })

        const btnExcluir = document.createElement("button");
        btnExcluir.textContent = "Excluir";

        btnExcluir.addEventListener("click", () => {
            const confirmar = confirm(
                `Deseja realmente excluir a conta ${conta.nome}?`
            );

            if (confirmar) {
                const indice = contas.indexOf(conta);

                if (indice !== -1) {
                    contas.splice(indice, 1);
                }

                mostrarContas(
                    contas.filter((item) => {
                        const pesquisa = campoPesquisa.value.toLowerCase();

                        return item.nome.toLowerCase().includes(pesquisa) ||
                            item.email.toLowerCase().includes(pesquisa);
                    })
                );
            }
        });


        cartao.appendChild(nome);
        cartao.appendChild(email);
        cartao.appendChild(senha);
        cartao.appendChild(btnVisualizar);
        cartao.appendChild(btnCopiar);
        cartao.appendChild(btnExcluir);
        cartao.appendChild(btnEditar);

        listaContas.appendChild(cartao);
    });
}


const campoPesquisa = document.getElementById("pesquisarConta");

campoPesquisa.addEventListener("input", () => {
    const pesquisa = campoPesquisa.value.toLowerCase();

    const contasFiltradas = contas.filter((conta) => {
        return conta.nome.toLowerCase().includes(pesquisa) ||
               conta.email.toLowerCase().includes(pesquisa);
    });

    mostrarContas(contasFiltradas);
});

mostrarContas();

const btnAdicionarConta = document.getElementById("btnAdicionarConta");


// Elementos do formulário
const formularioConta = document.getElementById("formularioConta");

const nomeConta = document.getElementById("nomeConta");
const emailConta = document.getElementById("emailConta");
const senhaConta = document.getElementById("senhaConta");

const btnSalvarConta = document.getElementById("btnSalvarConta");
const btnCancelarConta = document.getElementById("btnCancelarConta");

// Abre o formulário
btnAdicionarConta.addEventListener("click", () => {
    formularioConta.style.display = "block";
});

// Fecha e limpa o formulário
function fecharFormulario() {
    formularioConta.style.display = "none";

    nomeConta.value = "";
    emailConta.value = "";
    senhaConta.value = "";

    contaEditando = null;   
}

// Cancela o cadastro
btnCancelarConta.addEventListener("click", fecharFormulario);

// Salva uma nova conta ou atualiza uma existente
btnSalvarConta.addEventListener("click", () => {
    const nome = nomeConta.value.trim();
    const email = emailConta.value.trim();
    const senha = senhaConta.value;

    if (!nome || !email || !senha) {
        alert("Preencha todos os campos!");
        return;
    }

    if (contaEditando) {
        // Atualiza os dados da conta selecionada
        contaEditando.nome = nome;
        contaEditando.email = email;
        contaEditando.senha = senha;

        contaEditando = null;
    } else {
        // Cadastra uma nova conta
        const novaConta = {
            nome: nome,
            email: email,
            senha: senha
        };

        contas.push(novaConta);
    }

    campoPesquisa.value = "";
    mostrarContas();

    fecharFormulario();
});
