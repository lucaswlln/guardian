'use strict';

const { createCoreController } = require('@strapi/strapi').factories;
const { errors } = require('@strapi/utils');
const {
  getUserRoleType,
  unwrapPayload,
  resolveDocument,
  sanitizeDoacao,
} = require('../../../utils/mesa-helpers');

const { ValidationError, ForbiddenError, NotFoundError, UnauthorizedError } = errors;

const VALID_STATUSES = ['disponivel', 'esgotada', 'cancelada'];

function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime());
}

module.exports = createCoreController('api::doacao.doacao', ({ strapi }) => ({
  async find(ctx) {
    const user = ctx.state.user;
    const roleType = getUserRoleType(user);
    const minhas = ctx.query?.minhas === 'true';

    if (minhas) {
      if (!user) {
        throw new UnauthorizedError('Autenticação necessária para listar suas doações.');
      }
      if (roleType !== 'doador') {
        throw new ForbiddenError('Apenas doadores possuem doações cadastradas.');
      }

      const items = await strapi.documents('api::doacao.doacao').findMany({
        filters: {
          doador: { id: user.id },
        },
        populate: {
          doador: true,
          solicitacoes: {
            populate: {
              instituicao: true,
            },
            sort: { dataSolicitacao: 'desc' },
          },
        },
        sort: { createdAt: 'desc' },
      });

      return {
        data: items.map((item) => sanitizeDoacao(item, { includeSolicitacoes: true })),
        meta: { total: items.length },
      };
    }

    if (roleType === 'moderador' && ctx.query?.todas === 'true') {
      const items = await strapi.documents('api::doacao.doacao').findMany({
        populate: {
          doador: true,
          solicitacoes: {
            populate: {
              instituicao: true,
            },
          },
        },
        sort: { createdAt: 'desc' },
      });

      return {
        data: items.map((item) => sanitizeDoacao(item, { includeSolicitacoes: true })),
        meta: { total: items.length },
      };
    }

    const items = await strapi.documents('api::doacao.doacao').findMany({
      filters: {
        status: 'disponivel',
        quantidade: { $gt: 0 },
      },
      populate: {
        doador: true,
      },
      sort: { validade: 'asc', createdAt: 'desc' },
    });

    return {
      data: items.map((item) => sanitizeDoacao(item, { includeSolicitacoes: false })),
      meta: { total: items.length },
    };
  },

  async findOne(ctx) {
    const user = ctx.state.user;
    const roleType = getUserRoleType(user);

    const doacao = await resolveDocument(strapi, 'api::doacao.doacao', ctx.params.id, {
      doador: true,
      solicitacoes: {
        populate: {
          instituicao: true,
        },
      },
    });

    if (!doacao) {
      throw new NotFoundError('Doação não encontrada.');
    }

    const isOwner = Boolean(user && roleType === 'doador' && doacao.doador?.id === user.id);
    const isModerator = roleType === 'moderador';

    if (!isOwner && !isModerator && (doacao.status !== 'disponivel' || doacao.quantidade <= 0)) {
      throw new NotFoundError('Doação indisponível ou não encontrada.');
    }

    return {
      data: sanitizeDoacao(doacao, { includeSolicitacoes: isOwner || isModerator }),
    };
  },

  async create(ctx) {
    const user = ctx.state.user;
    const roleType = getUserRoleType(user);

    if (!user) {
      throw new UnauthorizedError('Autenticação necessária.');
    }
    if (roleType !== 'doador') {
      throw new ForbiddenError('Apenas usuários com papel de doador podem cadastrar doações.');
    }

    const payload = unwrapPayload(ctx.request.body);
    const alimento = typeof payload.alimento === 'string' ? payload.alimento.trim() : '';
    const localRetirada = typeof payload.localRetirada === 'string' ? payload.localRetirada.trim() : '';
    const validade = typeof payload.validade === 'string' ? payload.validade.trim() : '';
    const quantidade = Number(payload.quantidade);

    if (alimento.length < 2 || alimento.length > 120) {
      throw new ValidationError('Informe o nome do alimento (entre 2 e 120 caracteres).');
    }
    if (!Number.isInteger(quantidade) || quantidade < 1) {
      throw new ValidationError('A quantidade deve ser um número inteiro maior ou igual a 1.');
    }
    if (!isValidDateString(validade)) {
      throw new ValidationError('Informe uma data de validade válida (AAAA-MM-DD).');
    }
    if (localRetirada.length < 3 || localRetirada.length > 200) {
      throw new ValidationError('Informe o local de retirada (entre 3 e 200 caracteres).');
    }

    const created = await strapi.documents('api::doacao.doacao').create({
      data: {
        alimento,
        quantidade,
        validade,
        localRetirada,
        status: 'disponivel',
        doador: user.documentId || user.id,
      },
      populate: {
        doador: true,
      },
    });

    ctx.status = 201;
    return {
      data: sanitizeDoacao(created),
    };
  },

  async update(ctx) {
    const user = ctx.state.user;
    const roleType = getUserRoleType(user);

    if (!user) {
      throw new UnauthorizedError('Autenticação necessária.');
    }

    const existing = await resolveDocument(strapi, 'api::doacao.doacao', ctx.params.id, {
      doador: true,
    });

    if (!existing) {
      throw new NotFoundError('Doação não encontrada.');
    }

    const payload = unwrapPayload(ctx.request.body);

    if (Object.prototype.hasOwnProperty.call(payload, 'doador')) {
      throw new ForbiddenError('Não é permitido alterar o doador responsável pela doação.');
    }

    if (roleType === 'moderador') {
      const allowedKeys = Object.keys(payload);
      if (
        allowedKeys.some((k) => k !== 'status') ||
        payload.status !== 'cancelada'
      ) {
        throw new ForbiddenError('Moderadores só podem alterar o status da doação para "cancelada".');
      }

      const updated = await strapi.documents('api::doacao.doacao').update({
        documentId: existing.documentId,
        data: { status: 'cancelada' },
        populate: { doador: true },
      });

      return { data: sanitizeDoacao(updated) };
    }

    if (roleType !== 'doador' || existing.doador?.id !== user.id) {
      throw new ForbiddenError('Você só pode editar suas próprias doações.');
    }

    const updateData = {};

    if (payload.alimento !== undefined) {
      const alimento = typeof payload.alimento === 'string' ? payload.alimento.trim() : '';
      if (alimento.length < 2 || alimento.length > 120) {
        throw new ValidationError('O nome do alimento deve ter entre 2 e 120 caracteres.');
      }
      updateData.alimento = alimento;
    }

    if (payload.localRetirada !== undefined) {
      const localRetirada = typeof payload.localRetirada === 'string' ? payload.localRetirada.trim() : '';
      if (localRetirada.length < 3 || localRetirada.length > 200) {
        throw new ValidationError('O local de retirada deve ter entre 3 e 200 caracteres.');
      }
      updateData.localRetirada = localRetirada;
    }

    if (payload.validade !== undefined) {
      const validade = typeof payload.validade === 'string' ? payload.validade.trim() : '';
      if (!isValidDateString(validade)) {
        throw new ValidationError('Informe uma data de validade válida (AAAA-MM-DD).');
      }
      updateData.validade = validade;
    }

    if (payload.quantidade !== undefined) {
      const quantidade = Number(payload.quantidade);
      if (!Number.isInteger(quantidade) || quantidade < 0) {
        throw new ValidationError('A quantidade deve ser um número inteiro maior ou igual a 0.');
      }
      updateData.quantidade = quantidade;
    }

    if (payload.status !== undefined) {
      if (!VALID_STATUSES.includes(payload.status)) {
        throw new ValidationError('Status inválido. Use "disponivel", "esgotada" ou "cancelada".');
      }
      updateData.status = payload.status;
    }

    const finalQty = updateData.quantidade !== undefined ? updateData.quantidade : existing.quantidade;
    const finalStatus = updateData.status !== undefined ? updateData.status : existing.status;

    if (finalQty === 0 && finalStatus !== 'cancelada') {
      updateData.status = 'esgotada';
    } else if (finalQty > 0 && finalStatus === 'esgotada' && updateData.status === undefined) {
      updateData.status = 'disponivel';
    }

    const updated = await strapi.documents('api::doacao.doacao').update({
      documentId: existing.documentId,
      data: updateData,
      populate: {
        doador: true,
        solicitacoes: {
          populate: { instituicao: true },
        },
      },
    });

    return {
      data: sanitizeDoacao(updated, { includeSolicitacoes: true }),
    };
  },

  async delete(ctx) {
    const user = ctx.state.user;
    const roleType = getUserRoleType(user);

    if (!user) {
      throw new UnauthorizedError('Autenticação necessária.');
    }

    const existing = await resolveDocument(strapi, 'api::doacao.doacao', ctx.params.id, {
      doador: true,
      solicitacoes: true,
    });

    if (!existing) {
      throw new NotFoundError('Doação não encontrada.');
    }

    if (roleType !== 'doador' || existing.doador?.id !== user.id) {
      throw new ForbiddenError('Você só pode excluir suas próprias doações.');
    }

    await strapi.db.transaction(async () => {
      if (Array.isArray(existing.solicitacoes) && existing.solicitacoes.length > 0) {
        for (const sol of existing.solicitacoes) {
          await strapi.documents('api::solicitacao.solicitacao').delete({
            documentId: sol.documentId,
          });
        }
      }
      await strapi.documents('api::doacao.doacao').delete({
        documentId: existing.documentId,
      });
    });

    return {
      data: {
        id: existing.id,
        documentId: existing.documentId,
      },
    };
  },
}));
