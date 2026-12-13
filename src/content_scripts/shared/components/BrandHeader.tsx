export default function BrandHeader() {
  return (
    <span className='bg-fb-blue p-1.5 rounded-lg inline-flex shrink-0'>
      <img
        src={chrome.runtime.getURL('icon.svg')}
        alt='Friend Focus'
        className='w-6 h-6'
      />
    </span>
  );
}
