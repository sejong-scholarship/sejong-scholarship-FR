import raw from '../data/departments.json';

export type Department = {
  code: string;
  name: string;
  college: string;
  field: string;
  program_years: number;
  aliases: string[];
};

/** pipeline data/departments.json 사본 (출처는 README) */
export const DEPARTMENTS: Department[] = raw as Department[];
