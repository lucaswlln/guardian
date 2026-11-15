
// Contas fictícias para testar a tela
const contas = [
    {nome: "Google", email: "usuario@gmail.com", senha: "minhasenha123"},
    {nome: "Instagram", email: "usuario@email.com", senha: "senhaInstagram456"},
    {nome: "GitHub", email: "usuario@email.com", senha: "github789"} ];

const listaContas = document.getElementById("contas");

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

        cartao.appendChild(nome);
        cartao.appendChild(email);
        cartao.appendChild(senha);
        cartao.appendChild(btnVisualizar);
        cartao.appendChild(btnCopiar);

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

btnAdicionarConta.addEventListener("click", () => {

    const nome = prompt("Qual é o nome do serviço?");

    if (!nome || nome.trim() === "") {
        return;
    }

    const email = prompt("Qual é o e-mail ou usuário da conta?");

    if (!email || email.trim() === "") {
        return;
    }

    const senha = prompt("Qual é a senha da conta?");

    if (!senha || senha.trim() === "") {
        return;
    }

    const novaConta = {
        nome: nome.trim(),
        email: email.trim(),
        senha: senha
    };

    contas.push(novaConta);

    campoPesquisa.value = "";
    mostrarContas();
});
