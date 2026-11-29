const formLogin = document.querySelector('#login');

const campoSenha = document.querySelector('#pw');
const botaoMostrarSenha = document.querySelector('#eye');

botaoMostrarSenha.addEventListener('click', () => {
    const mostrar = campoSenha.type === 'password';

    campoSenha.type = mostrar ? 'text' : 'password';
    botaoMostrarSenha.setAttribute('aria-pressed', String(mostrar));
    botaoMostrarSenha.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
});

formLogin.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const email = document.querySelector('#email').value.trim();
    const senha = document.querySelector('#pw').value;

    if (!email || !senha) {
        alert('Preencha seu email e senha');
        return;
    }

    const payload = {email, senha};

    console.log('Dados de login:', {
        ...payload,
        senha: '••••••••'
    });

    alert('Validado. Falta integrar com Strapi');
});