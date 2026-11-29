const botaoTrocar = document.querySelector('#trocarIMG');
const fundoModal = document.querySelector('#fundoModal');

botaoTrocar.addEventListener('click', () => {
    fundoModal.classList.toggle('oculto');
});

// Fecha ao clicar fora do painel e esc
fundoModal.addEventListener('click', (evento) => {
    if (evento.target === fundoModal) {
        fundoModal.classList.add('oculto');
    }
});
document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') {
        fundoModal.classList.add('oculto');
    }
});

const imagemPerfil = document.querySelector('#imagemPerfil');
const avatares = document.querySelectorAll('.imgAvatar');

// mantem salvo o avatar q foi escolhido pra quando der refresh, ele manter
const avatarSalvo = localStorage.getItem('avatarPerfil');

if (avatarSalvo) {
    imagemPerfil.src = avatarSalvo;
}

avatares.forEach((avatar) => {
    avatar.addEventListener('click', () => {
        imagemPerfil.src = avatar.src;
        imagemPerfil.alt = avatar.alt;

        localStorage.setItem('avatarPerfil', avatar.getAttribute('src'));

        fundoModal.classList.add('oculto');
    });
});

const formAlterarSenha = document.querySelector('#formAlterarSenha');

formAlterarSenha.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const senhaAtual = formAlterarSenha.elements.senhaAtual.value;
    const novaSenha = formAlterarSenha.elements.novaSenha.value;
    const confirmarSenha = formAlterarSenha.elements.confirmarSenha.value;

    if (!senhaAtual || !novaSenha || !confirmarSenha) {
        alert('Preencha todos os campos.');
        return;
    }

    if (novaSenha !== confirmarSenha) {
        alert('A confirmação da nova senha não corresponde.');
        return;
    }

    if (senhaAtual === novaSenha) {
        alert('A nova senha deve ser diferente da senha atual.');
        return;
    }

    // tem q integrar com back ainda
});