
// Contas fictícias para testar a tela
const contas = [
    {nome: "Google", email: "usuario@gmail.com", senha: "minhasenha123"},
    {nome: "Instagram", email: "usuario@email.com", senha: "senhaInstagram456"},
    {nome: "GitHub", email: "usuario@email.com", senha: "github789"} ];

const listaContas = document.getElementById("contas");

function mostrarContas() {
    listaContas.innerHTML = "";

    contas.forEach((conta) => {
        const cartao = document.createElement("div");
        cartao.classList.add("cartaoConta");

        cartao.innerHTML = `<h3>${conta.nome}</h3> <p>${conta.email}</p> <p>Senha: ••••••••</p>`;

        listaContas.appendChild(cartao);
    });
}

mostrarContas();
