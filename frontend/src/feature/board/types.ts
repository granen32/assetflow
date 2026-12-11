/** BE 응답 계약과 일치하는 기능별 타입. */
export type BoardItem = {id:number;authorId:number;authorName:string;title:string;createdAt:string;updatedAt:string;version:number};
export type BoardDetail = BoardItem & {body:string;canEdit:boolean};
export type BoardHistory = {id:number;actorId:number;actorName:string;action:"CREATE"|"UPDATE"|"DELETE";title:string;body:string;postVersion:number;occurredAt:string};
export type BoardPage<T> = {content:T[];page:number;size:number;totalElements:number;totalPages:number};
