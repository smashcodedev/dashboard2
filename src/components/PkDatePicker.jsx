import DatePicker from "react-datepicker";
import { pkToLocalWall, localWallToPk, toMillis } from "../utils/pkTime";

/**
 * A single-date picker that works in Pakistan time whatever the computer's time zone is.
 * `selected` and `onChange` use real moments (Date). The picker shows the Pakistan wall clock.
 */
export default function PkDatePicker({ selected, onChange, ...rest }) {
  const local = toMillis(selected) === null ? null : pkToLocalWall(selected);
  return (
    <DatePicker
      {...rest}
      selected={local}
      onChange={(d, e) => onChange && onChange(d ? localWallToPk(d) : d, e)}
    />
  );
}
