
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

        cartao.appendChild(nome);
        cartao.appendChild(email);
        cartao.appendChild(senha);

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
