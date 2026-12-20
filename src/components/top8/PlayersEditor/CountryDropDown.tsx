import { useMemo } from "react";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";

import { DropDownSelect } from "@/components/shared/DropDownSelect/DropDownSelect";
import { getCountries, getCountryFlagSrc } from "@/utils/countries";

type Props = {
  selectedCountry: string;
  onCountryChange: (country: string) => void;
  disabled?: boolean;
};

export const CountryDropDown = ({
  selectedCountry,
  onCountryChange,
  disabled,
}: Props) => {
  const { _ } = useLingui();
  const options = useMemo(() => {
    const countryOptions = getCountries().map(({ code, name }) => ({
      id: code,
      value: code,
      display: name,
      imageSrc: getCountryFlagSrc(code),
    }));

    return [
      { id: "none", value: "", display: _(msg`None`) },
      ...countryOptions,
    ];
  }, [_]);

  const handleChange = (country: string) => {
    onCountryChange(country);
  };

  return (
    <DropDownSelect
      disabled={disabled}
      options={options}
      selectedValue={selectedCountry}
      onChange={handleChange}
      placeholder={_(msg`Select Country`)}
      searchable
    />
  );
};
