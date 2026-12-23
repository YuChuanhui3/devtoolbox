import { expect, it } from 'vitest';
import { detectLanguage } from './detectLanguage';

it.each([
  ['{"source":"fn main(){}"}', 'JSON'],
  ['"class Main {}"', 'JSON'],
  ['[{"incomplete":', 'JSON'],
  ['/* license */ public class Main { String s = "fn main()"; }', 'Java'],
  ['#!/usr/bin/python3\ndef add(a,b):return a+b', 'Python'],
  ['// main\nfn main(){println!("hello");}', 'Rust'],
  ['package main\nfunc main(){}', 'Go'],
  ['#include <stdio.h>\nint main(void){return 0;}', 'C'],
  ['#include <vector>\nint main(){std::vector<int> v;}', 'C++'],
  ['   ', null],
  ['unknown', null],
])('detects %s', (input, expected) => {
  expect(detectLanguage(input)).toBe(expected);
});
