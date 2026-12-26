import { Link } from 'react-router';
import checkIcon from '../../assets/icons/check-32-red.svg';
import { linkButtonClass, subButtonClass } from '../../components/Field';
import { StorageWarning } from './StorageWarning';

export function SavedView({
  storageBlocked,
  onEdit,
}: {
  storageBlocked: boolean;
  onEdit: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-[520px] flex-col items-center gap-5 p-6 md:p-10">
      <span className="flex size-10 items-center justify-center">
        <img src={checkIcon} alt="" />
      </span>
      <p className="text-center text-[15px]">
        입력한 조건으로 공고마다 지원 가능 여부를 판정했습니다.
      </p>
      {storageBlocked && <StorageWarning />}
      <Link to="/" className={`${linkButtonClass} w-full`}>
        맞춤 공고 보기
      </Link>
      <button
        type="button"
        className={`${subButtonClass} w-full`}
        onClick={onEdit}
      >
        프로필 수정
      </button>
    </div>
  );
}
