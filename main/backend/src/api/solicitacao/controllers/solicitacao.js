'use strict';

const { createCoreController } = require('@strapi/strapi').factories;
const { errors } = require('@strapi/utils');
const {
  getUserRoleType,
  unwrapPayload,
  resolveDocument,
  sanitizeSolicitacao,
} = require('../../../utils/mesa-helpers');

const { ValidationError, ForbiddenError, NotFoundError, UnauthorizedError } = errors;

module.exports = createCoreController('api::solicitacao.solicitacao', ({ strapi }) => ({
  async find(ctx) {
    const user = ctx.state.user;
    const roleType = getUserRoleType(user);

    if (!user) {
      throw new UnauthorizedError('Autenticação necessária.');
    }

    let filters = {};
    if (roleType === 'instituicao') {
      filters = {
        instituicao: { id: user.id },
      };
    } else if (roleType === 'doador') {
      filters = {
        doacao: {
          doador: { id: user.id },
        },
      };
    } else if (roleType === 'moderador') {
      filters = {};
    } else {
      throw new ForbiddenError('Papel sem permissão para consultar solicitações.');
    }

    const items = await strapi.documents('api::solicitacao.solicitacao').findMany({
      filters,
      populate: {
        doacao: {
          populate: {
            doador: true,
          },
        },
        instituicao: true,
      },
      sort: { dataSolicitacao: 'desc', createdAt: 'desc' },
    });

    return {
      data: items.map(sanitizeSolicitacao),
      meta: { total: items.length },
    };
  },

  async findOne(ctx) {
    const user = ctx.state.user;
    const roleType = getUserRoleType(user);

    if (!user) {
      throw new UnauthorizedError('Autenticação necessária.');
    }

    const solicitacao = await resolveDocument(strapi, 'api::solicitacao.solicitacao', ctx.params.id, {
      doacao: {
        populate: { doador: true },
      },
      instituicao: true,
    });

    if (!solicitacao) {
      throw new NotFoundError('Solicitação não encontrada.');
    }

    const isInstituicaoOwner = roleType === 'instituicao' && solicitacao.instituicao?.id === user.id;
    const isDoadorOwner = roleType === 'doador' && solicitacao.doacao?.doador?.id === user.id;
    const isModerator = roleType === 'moderador';

    if (!isInstituicaoOwner && !isDoadorOwner && !isModerator) {
      throw new ForbiddenError('Você não tem permissão para visualizar esta solicitação.');
    }

    return {
      data: sanitizeSolicitacao(solicitacao),
    };
  },

  async create(ctx) {
    const user = ctx.state.user;
    const roleType = getUserRoleType(user);

    if (!user) {
      throw new UnauthorizedError('Autenticação necessária.');
    }
    if (roleType !== 'instituicao') {
      throw new ForbiddenError('Apenas instituições autenticadas podem solicitar alimentos.');
    }

    const payload = unwrapPayload(ctx.request.body);

    if (
      Object.prototype.hasOwnProperty.call(payload, 'instituicao') &&
      String(payload.instituicao) !== String(user.id) &&
      String(payload.instituicao) !== String(user.documentId)
    ) {
      throw new ForbiddenError('Uma instituição não pode solicitar alimentos em nome de outra.');
    }

    const doacaoRef = payload.doacao;
    const quantidadeSolicitada = Number(payload.quantidadeSolicitada);

    if (!doacaoRef) {
      throw new ValidationError('Informe a doação desejada.');
    }
    if (!Number.isInteger(quantidadeSolicitada) || quantidadeSolicitada < 1) {
      throw new ValidationError('A quantidade solicitada deve ser um número inteiro maior ou igual a 1.');
    }

    const doacao = await resolveDocument(strapi, 'api::doacao.doacao', doacaoRef, {
      doador: true,
    });

    if (!doacao) {
      throw new NotFoundError('Doação não encontrada.');
    }
    if (doacao.status !== 'disponivel' || doacao.quantidade <= 0) {
      throw new ValidationError('Esta doação não está disponível para solicitação.');
    }
    if (quantidadeSolicitada > doacao.quantidade) {
      throw new ValidationError('A quantidade solicitada não pode ultrapassar a quantidade disponível na doação.');
    }

    const created = await strapi.documents('api::solicitacao.solicitacao').create({
      data: {
        quantidadeSolicitada,
        status: 'pendente',
        dataSolicitacao: new Date().toISOString(),
        doacao: doacao.documentId,
        instituicao: user.documentId || user.id,
      },
      populate: {
        doacao: {
          populate: { doador: true },
        },
        instituicao: true,
      },
    });

    ctx.status = 201;
    return {
      data: sanitizeSolicitacao(created),
    };
  },

  async update(ctx) {
    const user = ctx.state.user;
    const roleType = getUserRoleType(user);

    if (!user) {
      throw new UnauthorizedError('Autenticação necessária.');
    }

    const existing = await resolveDocument(strapi, 'api::solicitacao.solicitacao', ctx.params.id, {
      doacao: {
        populate: { doador: true },
      },
      instituicao: true,
    });

    if (!existing) {
      throw new NotFoundError('Solicitação não encontrada.');
    }

    const payload = unwrapPayload(ctx.request.body);
    const forbiddenFields = ['quantidadeSolicitada', 'doacao', 'instituicao', 'dataSolicitacao'];
    for (const field of forbiddenFields) {
      if (Object.prototype.hasOwnProperty.call(payload, field)) {
        throw new ForbiddenError(`Não é permitido alterar o campo "${field}" após a criação.`);
      }
    }

    const nextStatus = payload.status;
    if (!nextStatus) {
      throw new ValidationError('Informe o novo status da solicitação.');
    }

    if (existing.status !== 'pendente') {
      throw new ValidationError('Apenas solicitações pendentes podem ser alteradas.');
    }

    if (roleType === 'instituicao') {
      if (existing.instituicao?.id !== user.id) {
        throw new ForbiddenError('Você só pode gerenciar suas próprias solicitações.');
      }
      if (nextStatus !== 'cancelada') {
        throw new ForbiddenError('Instituições só podem cancelar solicitações pendentes.');
      }

      const updated = await strapi.documents('api::solicitacao.solicitacao').update({
        documentId: existing.documentId,
        data: { status: 'cancelada' },
        populate: {
          doacao: { populate: { doador: true } },
          instituicao: true,
        },
      });

      return { data: sanitizeSolicitacao(updated) };
    }

    if (roleType === 'doador') {
      if (existing.doacao?.doador?.id !== user.id) {
        throw new ForbiddenError('Você só pode responder solicitações referentes às suas próprias doações.');
      }
      if (nextStatus !== 'aprovada' && nextStatus !== 'recusada') {
        throw new ForbiddenError('O doador só pode aprovar ou recusar solicitações pendentes.');
      }

      if (nextStatus === 'recusada') {
        const updated = await strapi.documents('api::solicitacao.solicitacao').update({
          documentId: existing.documentId,
          data: { status: 'recusada' },
          populate: {
            doacao: { populate: { doador: true } },
            instituicao: true,
          },
        });

        return { data: sanitizeSolicitacao(updated) };
      }

      // Aprovação com verificação atômica da quantidade disponível
      const updated = await strapi.db.transaction(async () => {
        const freshSolicitacao = await strapi.documents('api::solicitacao.solicitacao').findOne({
          documentId: existing.documentId,
          populate: {
            doacao: { populate: { doador: true } },
            instituicao: true,
          },
        });

        if (!freshSolicitacao || freshSolicitacao.status !== 'pendente') {
          throw new ValidationError('Esta solicitação não está mais pendente.');
        }

        const doacao = freshSolicitacao.doacao;
        if (!doacao || doacao.status !== 'disponivel') {
          throw new ValidationError('Não é possível aprovar solicitação para uma doação indisponível ou cancelada.');
        }

        if (freshSolicitacao.quantidadeSolicitada > doacao.quantidade) {
          throw new ValidationError('A quantidade aprovada não pode ultrapassar a quantidade disponível na doação.');
        }

        const novaQuantidade = doacao.quantidade - freshSolicitacao.quantidadeSolicitada;
        const novoStatusDoacao = novaQuantidade === 0 ? 'esgotada' : 'disponivel';

        await strapi.documents('api::doacao.doacao').update({
          documentId: doacao.documentId,
          data: {
            quantidade: novaQuantidade,
            status: novoStatusDoacao,
          },
        });

        return strapi.documents('api::solicitacao.solicitacao').update({
          documentId: freshSolicitacao.documentId,
          data: { status: 'aprovada' },
          populate: {
            doacao: { populate: { doador: true } },
            instituicao: true,
          },
        });
      });

      return { data: sanitizeSolicitacao(updated) };
    }

    throw new ForbiddenError('Seu papel não possui permissão para alterar solicitações.');
  },

  async delete() {
    throw new ForbiddenError('Exclusão direta não permitida; utilize o cancelamento de solicitação.');
  },
}));
