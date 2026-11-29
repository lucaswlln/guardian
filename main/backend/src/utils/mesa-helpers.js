'use strict';

function getUserRoleType(user) {
  if (!user) return null;
  return user.role?.type || user.papel || null;
}

function sanitizeUserSummary(user) {
  if (!user) return null;
  return {
    id: user.id,
    documentId: user.documentId,
    username: user.username,
    nome: user.nome || user.username,
    papel: user.papel || user.role?.type || null,
    nomeInstituicao: user.nomeInstituicao || null,
    avatar: user.avatar || 'avatarPerfil2.png',
  };
}

function unwrapPayload(body) {
  if (!body || typeof body !== 'object') return {};
  if (body.data && typeof body.data === 'object' && !Array.isArray(body.data)) {
    return body.data;
  }
  return body;
}

async function resolveDocument(strapi, uid, idOrDocId, populate = []) {
  if (idOrDocId === undefined || idOrDocId === null || idOrDocId === '') {
    return null;
  }

  const strVal = String(idOrDocId).trim();
  let entity = await strapi.documents(uid).findOne({
    documentId: strVal,
    populate,
  });

  if (!entity && /^\d+$/.test(strVal)) {
    const row = await strapi.db.query(uid).findOne({
      where: { id: Number(strVal) },
      select: ['documentId'],
    });
    if (row?.documentId) {
      entity = await strapi.documents(uid).findOne({
        documentId: row.documentId,
        populate,
      });
    }
  }

  return entity || null;
}

function sanitizeDoacao(doacao, { includeSolicitacoes = false } = {}) {
  if (!doacao) return null;
  const result = {
    id: doacao.id,
    documentId: doacao.documentId,
    alimento: doacao.alimento,
    quantidade: doacao.quantidade,
    validade: doacao.validade,
    localRetirada: doacao.localRetirada,
    status: doacao.status,
    createdAt: doacao.createdAt,
    updatedAt: doacao.updatedAt,
    doador: sanitizeUserSummary(doacao.doador),
  };

  if (includeSolicitacoes && Array.isArray(doacao.solicitacoes)) {
    result.solicitacoes = doacao.solicitacoes.map((sol) => ({
      id: sol.id,
      documentId: sol.documentId,
      quantidadeSolicitada: sol.quantidadeSolicitada,
      status: sol.status,
      dataSolicitacao: sol.dataSolicitacao,
      createdAt: sol.createdAt,
      instituicao: sanitizeUserSummary(sol.instituicao),
    }));
  }

  return result;
}

function sanitizeSolicitacao(solicitacao) {
  if (!solicitacao) return null;
  return {
    id: solicitacao.id,
    documentId: solicitacao.documentId,
    quantidadeSolicitada: solicitacao.quantidadeSolicitada,
    status: solicitacao.status,
    dataSolicitacao: solicitacao.dataSolicitacao,
    createdAt: solicitacao.createdAt,
    updatedAt: solicitacao.updatedAt,
    doacao: solicitacao.doacao ? sanitizeDoacao(solicitacao.doacao) : null,
    instituicao: sanitizeUserSummary(solicitacao.instituicao),
  };
}

module.exports = {
  getUserRoleType,
  sanitizeUserSummary,
  unwrapPayload,
  resolveDocument,
  sanitizeDoacao,
  sanitizeSolicitacao,
};
