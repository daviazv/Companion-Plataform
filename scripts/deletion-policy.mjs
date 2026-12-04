export function deletionBlock({owner,protectedOwner,requested,openOrders,unsettledReservations,activeSubscriptions,activeExtras}){
 if(!/^[a-f0-9]{24}$/i.test(owner))return 'Identificador inválido';
 if(!protectedOwner)return 'Configure OWNER_USER_ID antes da manutenção';
 if(owner===protectedOwner)return 'Conta proprietária protegida';
 if(!requested)return 'Solicitação de exclusão ausente';
 if(openOrders||unsettledReservations)return 'Reconcilie cobranças e reservas antes de excluir';
 if(activeSubscriptions||activeExtras)return 'Resolva assinaturas e créditos adquiridos ativos antes de excluir';
 return null;
}
